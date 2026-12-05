import { describe, expect, it } from 'vitest';
import { createSeedState } from '../../data/seed';
import {
  addExpense,
  addProduct,
  adjustStock,
  createQuotation,
  emptyDraft,
  recordCustomerPayment,
  returnSaleItems,
  summarisePeriod,
  addToCart,
  calculateCartTotal,
  completeSale,
  receiveStock,
  recordWarrantyClaim,
  setCartQuantity,
  updateShopSettings,
} from '../posEngine';
import { generateUniqueInternalBarcode, resolveBarcodeOrSku } from '../../utils/barcode';
import { CartItem } from '../../types';

describe('DVULabs Hardware POS Engine', () => {
  it('seeds the demo catalogue with unique barcodes and a separate box barcode for M8 bolt', () => {
    const state = createSeedState();
    expect(state.products.length).toBeGreaterThanOrEqual(40);
    const codes = state.products.flatMap((p) => [p.barcode, p.boxBarcode].filter(Boolean));
    expect(new Set(codes).size).toBe(codes.length);
    expect(new Set(state.products.map((p) => p.id)).size).toBe(state.products.length);
    expect(new Set(state.products.map((p) => p.sku)).size).toBe(state.products.length);

    const bolt = state.products.find((p) => p.name === 'M8 bolt')!;
    const cable = state.products.find((p) => p.name === 'Electrical cable')!;
    const drill = state.products.find((p) => p.name === 'Cordless drill')!;
    const elbow = state.products.find((p) => p.name === 'PVC elbow')!;

    expect(bolt.priceLkr).toBe(35);
    expect(bolt.stock).toBe(240);
    expect(bolt.boxSize).toBe(100);
    expect(bolt.boxBarcode).toBeTruthy();
    expect(bolt.boxBarcode).not.toBe(bolt.barcode);

    expect(cable.priceLkr).toBe(160);
    expect(cable.stock).toBe(100);
    expect(cable.allowDecimal).toBe(true);

    expect(drill.priceLkr).toBe(18000);
    expect(drill.stock).toBe(3);
    expect(drill.requiresSerial).toBe(true);
    expect(drill.warrantyMonths).toBe(12);

    expect(elbow.priceLkr).toBe(90);
    expect(elbow.stock).toBe(50);

    const allCodes = [
      bolt.barcode,
      bolt.boxBarcode!,
      cable.barcode,
      drill.barcode,
      elbow.barcode,
    ];
    expect(new Set(allCodes).size).toBe(allCodes.length);
    expect(state.warranties).toHaveLength(1);
    expect(state.warranties[0].serialNumber).toBe('DRL-2026-0841');
  });

  it('sells 10 bolts and 2.5 metres of cable for LKR 750, cash 1000, change 250, leaving 230 bolts and 97.5m cable', () => {
    const state = createSeedState();
    const bolt = state.products.find((p) => p.name === 'M8 bolt')!;
    const cable = state.products.find((p) => p.name === 'Electrical cable')!;

    let cart: CartItem[] = [];
    cart = addToCart(cart, bolt, 10).cart;
    cart = addToCart(cart, cable, 2.5).cart;

    const total = calculateCartTotal(cart, state.products);
    expect(total).toBe(750);

    const result = completeSale(state, {
      cart,
      cashReceivedLkr: 1000,
      customerName: 'Nimal Perera',
    });

    expect(result.error).toBeUndefined();
    expect(result.sale).toBeDefined();
    expect(result.sale!.totalLkr).toBe(750);
    expect(result.sale!.cashReceivedLkr).toBe(1000);
    expect(result.sale!.changeLkr).toBe(250);
    expect(result.sale!.invoiceNumber).toBe('INV-0002');

    const updatedBolt = result.nextState.products.find((p) => p.id === bolt.id)!;
    const updatedCable = result.nextState.products.find((p) => p.id === cable.id)!;
    expect(updatedBolt.stock).toBe(230);
    expect(updatedCable.stock).toBe(97.5);
  });

  it('preserves original shop snapshot on saved invoices when settings change', () => {
    const state = createSeedState();
    const bolt = state.products.find((p) => p.name === 'M8 bolt')!;
    const cart = addToCart([], bolt, 2).cart;
    const saleRes = completeSale(state, { cart, cashReceivedLkr: 100 });
    const originalShopName = saleRes.sale!.shopSnapshot.shopName;

    const updatedState = updateShopSettings(saleRes.nextState, {
      ...saleRes.nextState.settings,
      shopName: 'Renamed Hardware Co',
      receiptFooter: 'New footer',
    });

    const savedInvoice = updatedState.sales.find(
      (s) => s.invoiceNumber === saleRes.sale!.invoiceNumber
    )!;
    expect(savedInvoice.shopSnapshot.shopName).toBe(originalShopName);
  });

  it('rejects fractional quantities for pieces/each and prevents selling above stock', () => {
    const state = createSeedState();
    const bolt = state.products.find((p) => p.name === 'M8 bolt')!;
    const cable = state.products.find((p) => p.name === 'Electrical cable')!;

    const fractionalBolt = setCartQuantity([], bolt, 1.5);
    expect(fractionalBolt.error).toBeTruthy();
    expect(fractionalBolt.cart).toHaveLength(0);

    const overStockBolt = setCartQuantity([], bolt, 241);
    expect(overStockBolt.error).toBeTruthy();

    const decimalCable = setCartQuantity([], cable, 2.5);
    expect(decimalCable.error).toBeUndefined();
    expect(decimalCable.cart[0].quantity).toBe(2.5);

    const overStockCable = setCartQuantity([], cable, 100.5);
    expect(overStockCable.error).toBeTruthy();
  });

  it('resolves bolt piece barcode to 1 piece and bolt box barcode to 100 pieces', () => {
    const state = createSeedState();
    const bolt = state.products.find((p) => p.name === 'M8 bolt')!;

    const pieceRes = resolveBarcodeOrSku(bolt.barcode, state.products);
    expect(pieceRes?.product.id).toBe(bolt.id);
    expect(pieceRes?.quantityToAdd).toBe(1);
    expect(pieceRes?.matchedAsBox).toBe(false);

    const boxRes = resolveBarcodeOrSku(bolt.boxBarcode!, state.products);
    expect(boxRes?.product.id).toBe(bolt.id);
    expect(boxRes?.quantityToAdd).toBe(100);
    expect(boxRes?.matchedAsBox).toBe(true);
  });

  it('requires serial numbers for drill checkout, saves warranty, and allows recording a claim', () => {
    const state = createSeedState();
    const drill = state.products.find((p) => p.name === 'Cordless drill')!;

    const cartMissingSerial = addToCart([], drill, 1).cart;
    const failedSale = completeSale(state, {
      cart: cartMissingSerial,
      cashReceivedLkr: 18000,
    });
    expect(failedSale.error).toBeTruthy();

    const cartWithSerial: CartItem[] = [
      { productId: drill.id, quantity: 1, serialNumbers: ['DRL-2026-9901'] },
    ];
    const okSale = completeSale(state, {
      cart: cartWithSerial,
      cashReceivedLkr: 20000,
      customerName: 'Kamal Jayasinghe',
    });
    expect(okSale.error).toBeUndefined();
    expect(okSale.sale!.changeLkr).toBe(2000);

    const warranty = okSale.nextState.warranties.find(
      (w) => w.serialNumber === 'DRL-2026-9901'
    );
    expect(warranty).toBeDefined();
    expect(warranty!.invoiceNumber).toBe('INV-0002');

    const claimed = recordWarrantyClaim(okSale.nextState, {
      warrantyId: warranty!.id,
      issue: 'Battery charger LED blinking',
      resolution: 'Replaced charger under demo warranty',
    });
    expect(claimed.error).toBeUndefined();
    const updatedWarranty = claimed.nextState.warranties.find(
      (w) => w.id === warranty!.id
    )!;
    expect(updatedWarranty.claims).toHaveLength(1);
  });

  it('receives 1 box of bolts (240 -> 340 pieces) and resolves newly generated product barcode at checkout', () => {
    const state = createSeedState();
    const bolt = state.products.find((p) => p.name === 'M8 bolt')!;

    const received = receiveStock(state, {
      productId: bolt.id,
      quantityToAdd: 100,
      referenceNote: '1 box received',
    });
    expect(received.error).toBeUndefined();
    expect(
      received.nextState.products.find((p) => p.id === bolt.id)!.stock
    ).toBe(340);

    const generatedBarcode = generateUniqueInternalBarcode(received.nextState.products);
    const added = addProduct(received.nextState, {
      name: 'Claw Hammer',
      unit: 'each',
      allowDecimal: false,
      priceLkr: 1450,
      openingStock: 12,
      requiresSerial: false,
      warrantyMonths: 0,
      barcode: generatedBarcode,
      category: 'Hand Tools',
    });
    expect(added.error).toBeUndefined();
    expect(added.product!.barcode).toBe(generatedBarcode);

    const resolved = resolveBarcodeOrSku(
      generatedBarcode,
      added.nextState.products
    );
    expect(resolved?.product.name).toBe('Claw Hammer');
    expect(resolved?.quantityToAdd).toBe(1);
  });
});

describe('Counter and back-office operations', () => {
  const find = (state: ReturnType<typeof createSeedState>, name: string) =>
    state.products.find((p) => p.name === name)!;

  it('applies a discount and refunds a return at the discounted rate', () => {
    const state = createSeedState();
    const bolt = find(state, 'M8 bolt');
    const sold = completeSale(state, { cart: addToCart([], bolt, 100).cart, cashReceivedLkr: 3150, discountLkr: 350 });
    expect(sold.sale!.totalLkr).toBe(3150);

    const returned = returnSaleItems(sold.nextState, {
      saleId: sold.sale!.id,
      lines: [{ productId: bolt.id, quantity: 10 }],
      reason: 'Wrong size',
    });
    expect(returned.saleReturn!.amountLkr).toBe(315);
    expect(returned.saleReturn!.cashRefundLkr).toBe(315);
    expect(find(returned.nextState, 'M8 bolt').stock).toBe(150);

    const tooMany = returnSaleItems(returned.nextState, {
      saleId: sold.sale!.id,
      lines: [{ productId: bolt.id, quantity: 91 }],
      reason: 'x',
    });
    expect(tooMany.error).toBeTruthy();
  });

  it('enforces credit limits, then takes returns and payments off the account', () => {
    const state = createSeedState();
    const cement = find(state, 'Cement 50kg');
    const cart = addToCart([], cement, 10).cart;

    const noCustomer = completeSale(state, { cart, cashReceivedLkr: 0, paymentMethod: 'credit' });
    expect(noCustomer.error).toBeTruthy();
    const overLimit = completeSale(state, { cart, cashReceivedLkr: 0, paymentMethod: 'credit', customerId: 'cus-nimal', discountLkr: -1 });
    expect(overLimit.error).toBeTruthy();

    const sold = completeSale(state, { cart, cashReceivedLkr: 3500, paymentMethod: 'credit', customerId: 'cus-nimal' });
    expect(sold.sale!.creditLkr).toBe(20000);
    const owes = (s: typeof state) => s.customers.find((c) => c.id === 'cus-nimal')!.balanceLkr;
    expect(owes(sold.nextState)).toBe(20000);
    expect(completeSale(sold.nextState, { cart: addToCart([], cement, 5).cart, cashReceivedLkr: 0, paymentMethod: 'credit', customerId: 'cus-nimal' }).error).toContain('Credit limit');

    const returned = returnSaleItems(sold.nextState, { saleId: sold.sale!.id, lines: [{ productId: cement.id, quantity: 2 }], reason: 'Extra' });
    expect(returned.saleReturn!.accountCreditLkr).toBe(4700);
    expect(returned.saleReturn!.cashRefundLkr).toBe(0);

    const paid = recordCustomerPayment(returned.nextState, { customerId: 'cus-nimal', amountLkr: 5300, method: 'cash', note: '' });
    expect(owes(paid.nextState)).toBe(10000);
  });

  it('removes the warranty when a serial item is returned', () => {
    const state = createSeedState();
    const res = returnSaleItems(state, {
      saleId: 'sale-seed-1',
      lines: [{ productId: 'prod-drill', quantity: 1, serialNumbers: ['DRL-2026-0841'] }],
      reason: 'Faulty',
    });
    expect(res.error).toBeUndefined();
    expect(res.nextState.warranties).toHaveLength(0);
  });

  it('saves quotations without touching stock, and records stock counts and daily cash', () => {
    const state = createSeedState();
    const bolt = find(state, 'M8 bolt');
    const quoted = createQuotation(state, { ...emptyDraft(), cart: addToCart([], bolt, 100).cart, discountValue: '10', discountType: 'percent' });
    expect(quoted.quote!.totalLkr).toBe(3150);
    expect(find(quoted.nextState, 'M8 bolt').stock).toBe(240);

    const counted = adjustStock(quoted.nextState, { productId: bolt.id, countedQty: 235, reason: 'Count' });
    expect(find(counted.nextState, 'M8 bolt').stock).toBe(235);

    const sold = completeSale(counted.nextState, { cart: addToCart([], bolt, 10).cart, cashReceivedLkr: 500 });
    const spent = addExpense(sold.nextState, { category: 'Transport', note: '', amountLkr: 100 });
    const today = summarisePeriod(spent.nextState, new Date(Date.now() - 60_000));
    expect(today.cashInDrawerLkr).toBe(250);
    expect(today.grossProfitLkr).toBe(80);
  });
});
