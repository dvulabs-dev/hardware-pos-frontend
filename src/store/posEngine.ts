import {
  BillDraft,
  CartItem,
  Customer,
  CustomerPayment,
  DemoUser,
  PaymentMethod,
  Quotation,
  SaleReturn,
  Supplier,
  PosState,
  Product,
  Role,
  Sale,
  SaleItemSnapshot,
  ShopSnapshot,
  StockMovement,
  UnitType,
  WarrantyRecord,
} from '../types';
import { addMonthsIso, formatQtyWithUnit, formatUnitLabel, roundMoney, roundQty } from '../utils/format';
import { generateUniqueInternalBarcode, generateUniqueSku } from '../utils/barcode';

export interface ValidationResult {
  valid: boolean;
  quantity?: number;
  error?: string;
}

export function validateCartQuantity(product: Product, requestedQty: number): ValidationResult {
  if (!Number.isFinite(requestedQty) || requestedQty <= 0) {
    return { valid: false, error: 'Quantity must be greater than zero.' };
  }

  const cleanQty = roundQty(requestedQty);

  if (!product.allowDecimal && !Number.isInteger(cleanQty)) {
    return {
      valid: false,
      error: `${product.name} is sold in whole ${formatUnitLabel(product.unit, 2)} only — fractional quantities are not allowed.`,
    };
  }

  if (cleanQty > product.stock) {
    return {
      valid: false,
      error: `Cannot sell ${formatQtyWithUnit(cleanQty, product.unit)} of ${product.name}. Only ${formatQtyWithUnit(product.stock, product.unit)} available.`,
    };
  }

  return { valid: true, quantity: cleanQty };
}

export function syncSerialArray(existing: string[], targetCount: number): string[] {
  const count = Math.max(0, Math.floor(targetCount));
  const next = existing.slice(0, count);
  while (next.length < count) {
    next.push('');
  }
  return next;
}

export function addToCart(
  cart: CartItem[],
  product: Product,
  deltaQty: number
): { cart: CartItem[]; error?: string } {
  const existing = cart.find((item) => item.productId === product.id);
  const currentQty = existing ? existing.quantity : 0;
  const targetQty = roundQty(currentQty + deltaQty);

  const check = validateCartQuantity(product, targetQty);
  if (!check.valid || check.quantity === undefined) {
    return { cart, error: check.error };
  }

  const nextQty = check.quantity;

  if (existing) {
    return {
      cart: cart.map((item) =>
        item.productId === product.id
          ? {
              ...item,
              quantity: nextQty,
              serialNumbers: product.requiresSerial
                ? syncSerialArray(item.serialNumbers, nextQty)
                : [],
            }
          : item
      ),
    };
  }

  return {
    cart: [
      ...cart,
      {
        productId: product.id,
        quantity: nextQty,
        serialNumbers: product.requiresSerial ? syncSerialArray([], nextQty) : [],
      },
    ],
  };
}

export function setCartQuantity(
  cart: CartItem[],
  product: Product,
  nextQty: number
): { cart: CartItem[]; error?: string } {
  const check = validateCartQuantity(product, nextQty);
  if (!check.valid || check.quantity === undefined) {
    return { cart, error: check.error };
  }

  const cleanQty = check.quantity;
  const existing = cart.find((item) => item.productId === product.id);
  if (!existing) {
    return {
      cart: [
        ...cart,
        {
          productId: product.id,
          quantity: cleanQty,
          serialNumbers: product.requiresSerial ? syncSerialArray([], cleanQty) : [],
        },
      ],
    };
  }

  return {
    cart: cart.map((item) =>
      item.productId === product.id
        ? {
            ...item,
            quantity: cleanQty,
            serialNumbers: product.requiresSerial
              ? syncSerialArray(item.serialNumbers, cleanQty)
              : [],
          }
        : item
    ),
  };
}

export function removeFromCart(cart: CartItem[], productId: string): CartItem[] {
  return cart.filter((item) => item.productId !== productId);
}

export function updateCartSerial(
  cart: CartItem[],
  productId: string,
  index: number,
  value: string
): CartItem[] {
  return cart.map((item) => {
    if (item.productId !== productId) return item;
    const nextSerials = [...item.serialNumbers];
    nextSerials[index] = value;
    return { ...item, serialNumbers: nextSerials };
  });
}

export function calculateCartTotal(cart: CartItem[], products: Product[]): number {
  const productMap = new Map(products.map((p) => [p.id, p]));
  let total = 0;
  for (const item of cart) {
    const product = productMap.get(item.productId);
    if (!product) continue;
    total += roundMoney(product.priceLkr * item.quantity);
  }
  return roundMoney(total);
}

export function getActiveUser(state: PosState): DemoUser {
  const exact = state.users.find((u) => u.id === state.activeUserId && u.active);
  if (exact && exact.role === state.activeRole) return exact;
  const byRole = state.users.find((u) => u.role === state.activeRole && u.active);
  if (byRole) return byRole;
  return {
    id: 'fallback',
    name: `Demo ${state.activeRole}`,
    role: state.activeRole,
    active: true,
  };
}

export function completeSale(
  state: PosState,
  params: {
    cart: CartItem[];
    cashReceivedLkr: number;
    customerName?: string;
    createdAt?: string;
    discountLkr?: number;
    paymentMethod?: PaymentMethod;
    customerId?: string;
    quoteId?: string;
  }
): { nextState: PosState; sale?: Sale; error?: string } {
  if (params.cart.length === 0) {
    return { nextState: state, error: 'Cart is empty.' };
  }

  const productMap = new Map(state.products.map((p) => [p.id, p]));
  const existingSerials = new Set(
    state.warranties.map((w) => w.serialNumber.trim().toUpperCase())
  );
  const seenSerialsInSale = new Set<string>();

  const saleItems: SaleItemSnapshot[] = [];
  let totalLkr = 0;

  for (const cartItem of params.cart) {
    const product = productMap.get(cartItem.productId);
    if (!product) {
      return { nextState: state, error: 'One of the items in the cart is no longer available.' };
    }

    const check = validateCartQuantity(product, cartItem.quantity);
    if (!check.valid || check.quantity === undefined) {
      return { nextState: state, error: check.error };
    }

    const qty = check.quantity;
    let cleanedSerials: string[] | undefined;

    if (product.requiresSerial) {
      const count = Math.floor(qty);
      if (cartItem.serialNumbers.length < count) {
        return {
          nextState: state,
          error: `Please enter ${count} serial number(s) for ${product.name}.`,
        };
      }
      cleanedSerials = [];
      for (let i = 0; i < count; i += 1) {
        const sn = (cartItem.serialNumbers[i] || '').trim();
        if (!sn) {
          return {
            nextState: state,
            error: `Serial number #${i + 1} is required for ${product.name}.`,
          };
        }
        const upper = sn.toUpperCase();
        if (seenSerialsInSale.has(upper)) {
          return {
            nextState: state,
            error: `Duplicate serial number "${sn}" in this sale.`,
          };
        }
        if (existingSerials.has(upper)) {
          return {
            nextState: state,
            error: `Serial number "${sn}" is already registered under an existing warranty.`,
          };
        }
        seenSerialsInSale.add(upper);
        cleanedSerials.push(sn);
      }
    }

    const lineTotalLkr = roundMoney(product.priceLkr * qty);
    totalLkr = roundMoney(totalLkr + lineTotalLkr);

    saleItems.push({
      productId: product.id,
      name: product.name,
      sku: product.sku,
      unit: product.unit,
      unitPriceLkr: product.priceLkr,
      unitCostLkr: product.costPriceLkr,
      quantity: qty,
      lineTotalLkr,
      serialNumbers: cleanedSerials,
      warrantyMonths: product.warrantyMonths > 0 ? product.warrantyMonths : undefined,
    });
  }

  const subtotalLkr = totalLkr;
  const discountLkr = roundMoney(params.discountLkr || 0);
  if (discountLkr < 0 || discountLkr > subtotalLkr) {
    return { nextState: state, error: 'Discount must be between zero and the bill amount.' };
  }
  totalLkr = roundMoney(subtotalLkr - discountLkr);

  const paymentMethod = params.paymentMethod || 'cash';
  const customer = state.customers.find((c) => c.id === params.customerId);
  let cashReceived = roundMoney(params.cashReceivedLkr);
  let changeLkr = 0;
  let creditLkr = 0;

  if (paymentMethod === 'cash') {
    if (!Number.isFinite(cashReceived) || cashReceived < totalLkr) {
      return {
        nextState: state,
        error: `Cash received must be at least ${totalLkr.toLocaleString('en-LK')}.`,
      };
    }
    changeLkr = roundMoney(cashReceived - totalLkr);
  } else if (paymentMethod === 'credit') {
    if (!customer) {
      return { nextState: state, error: 'Choose a saved customer for a credit sale.' };
    }
    cashReceived = Number.isFinite(cashReceived) && cashReceived > 0 ? cashReceived : 0;
    if (cashReceived > totalLkr) {
      return { nextState: state, error: 'Down payment cannot be more than the bill total.' };
    }
    creditLkr = roundMoney(totalLkr - cashReceived);
    if (roundMoney(customer.balanceLkr + creditLkr) > customer.creditLimitLkr) {
      return {
        nextState: state,
        error: `Credit limit exceeded for ${customer.name}. Available: LKR ${Math.max(0, customer.creditLimitLkr - customer.balanceLkr).toLocaleString('en-LK')}.`,
      };
    }
  } else {
    cashReceived = totalLkr;
  }

  const nowIso = params.createdAt || new Date().toISOString();
  const invoiceNumber = `INV-${String(state.nextInvoiceSeq).padStart(4, '0')}`;
  const actor = getActiveUser(state);
  const customerName = customer?.name || (params.customerName || '').trim() || 'Walk-in Customer';

  const newMovements: StockMovement[] = [];
  const newWarranties: WarrantyRecord[] = [];
  const updatedProducts = state.products.map((p) => ({ ...p }));
  const updatedProductMap = new Map(updatedProducts.map((p) => [p.id, p]));

  for (const line of saleItems) {
    const product = updatedProductMap.get(line.productId)!;
    const nextStock = roundQty(product.stock - line.quantity);
    product.stock = nextStock;

    newMovements.push({
      id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      productId: product.id,
      productName: product.name,
      unit: product.unit,
      type: 'sale',
      delta: -line.quantity,
      balanceAfter: nextStock,
      reference: invoiceNumber,
      actorName: actor.name,
      actorRole: actor.role,
      createdAt: nowIso,
    });

    if (line.serialNumbers && line.serialNumbers.length > 0 && product.warrantyMonths > 0) {
      const endIso = addMonthsIso(nowIso, product.warrantyMonths);
      for (const sn of line.serialNumbers) {
        newWarranties.push({
          id: `war-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          serialNumber: sn,
          productId: product.id,
          productName: product.name,
          invoiceNumber,
          saleDate: nowIso,
          warrantyEndDate: endIso,
          customerName,
          claims: [],
        });
      }
    }
  }

  const sale: Sale = {
    id: `sale-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    invoiceNumber,
    createdAt: nowIso,
    cashierName: actor.name,
    customerName,
    customerId: customer?.id,
    items: saleItems,
    subtotalLkr,
    discountLkr,
    totalLkr,
    paymentMethod,
    cashReceivedLkr: cashReceived,
    changeLkr,
    creditLkr,
    shopSnapshot: { ...state.settings },
  };

  const nextState: PosState = {
    ...state,
    products: updatedProducts,
    stockMovements: [...newMovements, ...state.stockMovements],
    sales: [sale, ...state.sales],
    warranties: [...newWarranties, ...state.warranties],
    customers: creditLkr
      ? state.customers.map((c) =>
          c.id === customer!.id ? { ...c, balanceLkr: roundMoney(c.balanceLkr + creditLkr) } : c
        )
      : state.customers,
    quotations: params.quoteId
      ? state.quotations.map((q) =>
          q.id === params.quoteId ? { ...q, convertedInvoice: invoiceNumber } : q
        )
      : state.quotations,
    nextInvoiceSeq: state.nextInvoiceSeq + 1,
  };

  return { nextState, sale };
}

export function receiveStock(
  state: PosState,
  params: {
    productId: string;
    quantityToAdd: number;
    referenceNote?: string;
  }
): { nextState: PosState; movement?: StockMovement; error?: string } {
  const product = state.products.find((p) => p.id === params.productId);
  if (!product) {
    return { nextState: state, error: 'Product not found.' };
  }

  const qty = roundQty(params.quantityToAdd);
  if (!Number.isFinite(qty) || qty <= 0) {
    return { nextState: state, error: 'Receive quantity must be greater than zero.' };
  }

  if (!product.allowDecimal && !Number.isInteger(qty)) {
    return {
      nextState: state,
      error: `${product.name} must be received in whole ${formatUnitLabel(product.unit, 2)}.`,
    };
  }

  const actor = getActiveUser(state);
  const nextStock = roundQty(product.stock + qty);
  const nowIso = new Date().toISOString();

  const movement: StockMovement = {
    id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    productId: product.id,
    productName: product.name,
    unit: product.unit,
    type: 'receive',
    delta: qty,
    balanceAfter: nextStock,
    reference: (params.referenceNote || '').trim() || `Stock received (+${formatQtyWithUnit(qty, product.unit)})`,
    actorName: actor.name,
    actorRole: actor.role,
    createdAt: nowIso,
  };

  const nextState: PosState = {
    ...state,
    products: state.products.map((p) =>
      p.id === product.id ? { ...p, stock: nextStock } : p
    ),
    stockMovements: [movement, ...state.stockMovements],
  };

  return { nextState, movement };
}

export interface NewProductInput {
  name: string;
  sku?: string;
  barcode?: string;
  unit: UnitType;
  allowDecimal: boolean;
  priceLkr: number;
  openingStock: number;
  requiresSerial: boolean;
  warrantyMonths: number;
  category?: string;
  boxSize?: number;
  boxBarcode?: string;
  costPriceLkr?: number;
  reorderLevel?: number;
  supplierId?: string;
  art?: Product['art'];
  imageDataUrl?: string | null;
}

export function addProduct(
  state: PosState,
  input: NewProductInput
): { nextState: PosState; product?: Product; error?: string } {
  const name = input.name.trim();
  if (!name) {
    return { nextState: state, error: 'Product name is required.' };
  }

  const priceLkr = roundMoney(input.priceLkr);
  if (!Number.isFinite(priceLkr) || priceLkr <= 0) {
    return { nextState: state, error: 'Price must be greater than LKR 0.' };
  }

  const openingStock = roundQty(input.openingStock);
  if (!Number.isFinite(openingStock) || openingStock < 0) {
    return { nextState: state, error: 'Opening stock cannot be negative.' };
  }

  if (!input.allowDecimal && !Number.isInteger(openingStock)) {
    return {
      nextState: state,
      error: `Opening stock for ${formatUnitLabel(input.unit, 2)} must be a whole number.`,
    };
  }

  const sku = (input.sku || '').trim() || generateUniqueSku(name, state.products);
  const barcode = (input.barcode || '').trim() || generateUniqueInternalBarcode(state.products);

  const skuCollision = state.products.some((p) => p.sku.toLowerCase() === sku.toLowerCase());
  if (skuCollision) {
    return { nextState: state, error: `SKU "${sku}" is already used by another product.` };
  }

  const barcodeCollision = state.products.some(
    (p) =>
      p.barcode.toLowerCase() === barcode.toLowerCase() ||
      (p.boxBarcode && p.boxBarcode.toLowerCase() === barcode.toLowerCase())
  );
  if (barcodeCollision) {
    return { nextState: state, error: `Barcode "${barcode}" is already assigned to another product.` };
  }

  const boxSize = input.boxSize && input.boxSize > 1 ? Math.floor(input.boxSize) : undefined;
  const boxBarcode = boxSize ? (input.boxBarcode || '').trim() || `B${barcode}` : undefined;

  const product: Product = {
    id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    sku,
    barcode,
    boxBarcode,
    boxSize,
    unit: input.unit,
    allowDecimal: input.allowDecimal,
    priceLkr,
    costPriceLkr: Math.max(0, roundMoney(input.costPriceLkr || 0)),
    reorderLevel: Math.max(0, input.reorderLevel ?? 5),
    supplierId: input.supplierId || undefined,
    art: input.art,
    imageDataUrl: input.imageDataUrl || null,
    stock: openingStock,
    requiresSerial: input.requiresSerial,
    warrantyMonths: input.warrantyMonths > 0 ? Math.floor(input.warrantyMonths) : 0,
    category: (input.category || '').trim() || 'General',
    isSeed: false,
  };

  const actor = getActiveUser(state);
  const nowIso = new Date().toISOString();
  const movements = [...state.stockMovements];

  if (openingStock > 0) {
    movements.unshift({
      id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      productId: product.id,
      productName: product.name,
      unit: product.unit,
      type: 'opening',
      delta: openingStock,
      balanceAfter: openingStock,
      reference: 'New product opening stock',
      actorName: actor.name,
      actorRole: actor.role,
      createdAt: nowIso,
    });
  }

  return {
    nextState: {
      ...state,
      products: [...state.products, product],
      stockMovements: movements,
    },
    product,
  };
}

export function recordWarrantyClaim(
  state: PosState,
  params: { warrantyId: string; issue: string; resolution: string }
): { nextState: PosState; error?: string } {
  const issue = params.issue.trim();
  if (!issue) {
    return { nextState: state, error: 'Please describe the warranty issue.' };
  }

  const target = state.warranties.find((w) => w.id === params.warrantyId);
  if (!target) {
    return { nextState: state, error: 'Warranty record not found.' };
  }

  const actor = getActiveUser(state);
  const claim = {
    id: `clm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    issue,
    resolution: params.resolution.trim() || 'Logged for inspection',
    recordedBy: actor.name,
  };

  return {
    nextState: {
      ...state,
      warranties: state.warranties.map((w) =>
        w.id === params.warrantyId ? { ...w, claims: [claim, ...w.claims] } : w
      ),
    },
  };
}

export function updateShopSettings(state: PosState, nextSettings: ShopSnapshot): PosState {
  return {
    ...state,
    settings: { ...nextSettings },
  };
}

export function switchActiveRole(state: PosState, role: Role, specificUserId?: string): PosState {
  const matchingUser =
    (specificUserId && state.users.find((u) => u.id === specificUserId && u.active)) ||
    state.users.find((u) => u.role === role && u.active);

  return {
    ...state,
    activeRole: role,
    activeUserId: matchingUser ? matchingUser.id : state.activeUserId,
  };
}

// ---------------------------------------------------------------------------
// Counter, stock and back-office operations
// ---------------------------------------------------------------------------

type Result = { nextState: PosState; error?: string };

function newId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function emptyDraft(): BillDraft {
  return { cart: [], customerId: '', customerName: '', discountValue: '', discountType: 'amount' };
}

export function calculateDiscount(
  subtotalLkr: number,
  value: string,
  type: BillDraft['discountType']
): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  const amount = type === 'percent' ? (subtotalLkr * Math.min(n, 100)) / 100 : n;
  return roundMoney(Math.min(amount, subtotalLkr));
}

export function isLowStock(product: Product): boolean {
  return !product.archived && product.stock <= product.reorderLevel;
}

export type ProductChanges = Pick<
  Product,
  'name' | 'category' | 'priceLkr' | 'costPriceLkr' | 'reorderLevel' | 'supplierId' | 'barcode' | 'art' | 'imageDataUrl'
>;

export function updateProduct(state: PosState, productId: string, changes: ProductChanges): Result {
  if (!changes.name.trim()) return { nextState: state, error: 'Product name is required.' };
  if (!(changes.priceLkr > 0)) return { nextState: state, error: 'Price must be greater than LKR 0.' };
  const code = changes.barcode.trim().toLowerCase();
  if (!code) return { nextState: state, error: 'Barcode is required.' };
  const clash = state.products.some(
    (p) => p.id !== productId && [p.barcode, p.boxBarcode].some((b) => b?.toLowerCase() === code)
  );
  if (clash) return { nextState: state, error: 'That barcode belongs to another product.' };
  return {
    nextState: {
      ...state,
      products: state.products.map((p) =>
        p.id === productId
          ? { ...p, ...changes, name: changes.name.trim(), barcode: changes.barcode.trim() }
          : p
      ),
    },
  };
}

export function setProductArchived(state: PosState, productId: string, archived: boolean): PosState {
  return {
    ...state,
    products: state.products.map((p) => (p.id === productId ? { ...p, archived } : p)),
  };
}

/** Sets stock to a physically counted quantity and records why. */
export function adjustStock(
  state: PosState,
  params: { productId: string; countedQty: number; reason: string }
): Result {
  const product = state.products.find((p) => p.id === params.productId);
  if (!product) return { nextState: state, error: 'Product not found.' };
  const counted = roundQty(params.countedQty);
  if (!Number.isFinite(counted) || counted < 0) {
    return { nextState: state, error: 'Counted quantity cannot be negative.' };
  }
  if (!product.allowDecimal && !Number.isInteger(counted)) {
    return { nextState: state, error: 'This product is counted in whole units.' };
  }
  if (!params.reason.trim()) return { nextState: state, error: 'Give a reason for the adjustment.' };
  const delta = roundQty(counted - product.stock);
  if (delta === 0) return { nextState: state, error: 'Counted quantity matches current stock.' };
  const actor = getActiveUser(state);
  return {
    nextState: {
      ...state,
      products: state.products.map((p) => (p.id === product.id ? { ...p, stock: counted } : p)),
      stockMovements: [
        {
          id: newId('mov'),
          productId: product.id,
          productName: product.name,
          unit: product.unit,
          type: 'adjust',
          delta,
          balanceAfter: counted,
          reference: params.reason.trim(),
          actorName: actor.name,
          actorRole: actor.role,
          createdAt: new Date().toISOString(),
        },
        ...state.stockMovements,
      ],
    },
  };
}

export function returnSaleItems(
  state: PosState,
  params: {
    saleId: string;
    lines: { productId: string; quantity: number; serialNumbers?: string[] }[];
    reason: string;
  }
): Result & { saleReturn?: SaleReturn } {
  const sale = state.sales.find((s) => s.id === params.saleId);
  if (!sale) return { nextState: state, error: 'Invoice not found.' };
  const wanted = params.lines.filter((l) => l.quantity > 0);
  if (wanted.length === 0) return { nextState: state, error: 'Enter the quantity being returned.' };
  if (!params.reason.trim()) return { nextState: state, error: 'Give a reason for the return.' };

  // Refunds carry the same share of any bill discount as the original sale.
  const paidRatio = sale.subtotalLkr > 0 ? sale.totalLkr / sale.subtotalLkr : 1;
  const lines: SaleReturn['lines'] = [];
  const returnedSerials = new Set<string>();

  for (const line of wanted) {
    const item = sale.items.find((i) => i.productId === line.productId);
    if (!item) return { nextState: state, error: 'That item is not on this invoice.' };
    const available = roundQty(item.quantity - (item.returnedQty || 0));
    const qty = roundQty(line.quantity);
    if (qty > available) {
      return { nextState: state, error: `Only ${formatQtyWithUnit(available, item.unit)} of ${item.name} can be returned.` };
    }
    const product = state.products.find((p) => p.id === line.productId);
    if (product && !product.allowDecimal && !Number.isInteger(qty)) {
      return { nextState: state, error: `${item.name} must be returned in whole units.` };
    }
    if (item.serialNumbers?.length) {
      const serials = line.serialNumbers || [];
      if (serials.length !== qty || serials.some((sn) => !item.serialNumbers!.includes(sn))) {
        return { nextState: state, error: `Select the serial numbers being returned for ${item.name}.` };
      }
      serials.forEach((sn) => returnedSerials.add(sn));
    }
    lines.push({
      productId: item.productId,
      name: item.name,
      unit: item.unit,
      quantity: qty,
      amountLkr: roundMoney(item.unitPriceLkr * qty * paidRatio),
      costLkr: roundMoney(item.unitCostLkr * qty),
    });
  }

  const amountLkr = roundMoney(lines.reduce((sum, l) => sum + l.amountLkr, 0));
  const customer = state.customers.find((c) => c.id === sale.customerId);
  const alreadyCredited = state.returns
    .filter((r) => r.saleId === sale.id)
    .reduce((sum, r) => sum + r.accountCreditLkr, 0);
  const accountCreditLkr = customer
    ? roundMoney(Math.max(0, Math.min(amountLkr, sale.creditLkr - alreadyCredited, customer.balanceLkr)))
    : 0;

  const actor = getActiveUser(state);
  const nowIso = new Date().toISOString();
  const returnNumber = `RET-${String(state.nextReturnSeq).padStart(4, '0')}`;
  const saleReturn: SaleReturn = {
    id: newId('ret'),
    returnNumber,
    saleId: sale.id,
    invoiceNumber: sale.invoiceNumber,
    createdAt: nowIso,
    customerName: sale.customerName,
    lines,
    reason: params.reason.trim(),
    amountLkr,
    accountCreditLkr,
    cashRefundLkr: roundMoney(amountLkr - accountCreditLkr),
    recordedBy: actor.name,
  };

  const products = state.products.map((p) => ({ ...p }));
  const movements = lines.flatMap((l) => {
    const product = products.find((p) => p.id === l.productId);
    if (!product) return [];
    product.stock = roundQty(product.stock + l.quantity);
    return [
      {
        id: newId('mov'),
        productId: product.id,
        productName: product.name,
        unit: product.unit,
        type: 'return' as const,
        delta: l.quantity,
        balanceAfter: product.stock,
        reference: `${returnNumber} (${sale.invoiceNumber})`,
        actorName: actor.name,
        actorRole: actor.role,
        createdAt: nowIso,
      },
    ];
  });

  return {
    saleReturn,
    nextState: {
      ...state,
      products,
      stockMovements: [...movements, ...state.stockMovements],
      returns: [saleReturn, ...state.returns],
      sales: state.sales.map((s) =>
        s.id !== sale.id
          ? s
          : {
              ...s,
              items: s.items.map((i) => {
                const line = lines.find((l) => l.productId === i.productId);
                return line ? { ...i, returnedQty: roundQty((i.returnedQty || 0) + line.quantity) } : i;
              }),
            }
      ),
      warranties: state.warranties.filter(
        (w) => !(w.invoiceNumber === sale.invoiceNumber && returnedSerials.has(w.serialNumber))
      ),
      customers: state.customers.map((c) =>
        c.id === customer?.id ? { ...c, balanceLkr: roundMoney(c.balanceLkr - accountCreditLkr) } : c
      ),
      nextReturnSeq: state.nextReturnSeq + 1,
    },
  };
}

export function saveCustomer(
  state: PosState,
  input: Omit<Customer, 'id' | 'balanceLkr'> & { id?: string }
): Result & { customerId?: string } {
  const name = input.name.trim();
  if (!name) return { nextState: state, error: 'Customer name is required.' };
  if (!(input.creditLimitLkr >= 0)) return { nextState: state, error: 'Credit limit cannot be negative.' };
  const id = input.id || newId('cus');
  const existing = state.customers.find((c) => c.id === id);
  const record: Customer = { ...input, id, name, balanceLkr: existing?.balanceLkr || 0 };
  return {
    customerId: id,
    nextState: {
      ...state,
      customers: existing
        ? state.customers.map((c) => (c.id === id ? record : c))
        : [...state.customers, record],
    },
  };
}

export function recordCustomerPayment(
  state: PosState,
  params: { customerId: string; amountLkr: number; method: CustomerPayment['method']; note: string }
): Result {
  const customer = state.customers.find((c) => c.id === params.customerId);
  if (!customer) return { nextState: state, error: 'Customer not found.' };
  const amount = roundMoney(params.amountLkr);
  if (!(amount > 0)) return { nextState: state, error: 'Enter the amount paid.' };
  if (amount > customer.balanceLkr) {
    return { nextState: state, error: 'Payment is more than the amount owed.' };
  }
  return {
    nextState: {
      ...state,
      customers: state.customers.map((c) =>
        c.id === customer.id ? { ...c, balanceLkr: roundMoney(c.balanceLkr - amount) } : c
      ),
      customerPayments: [
        {
          id: newId('pay'),
          customerId: customer.id,
          amountLkr: amount,
          method: params.method,
          note: params.note.trim(),
          createdAt: new Date().toISOString(),
          recordedBy: getActiveUser(state).name,
        },
        ...state.customerPayments,
      ],
    },
  };
}

export function saveSupplier(state: PosState, input: Omit<Supplier, 'id'> & { id?: string }): Result {
  if (!input.name.trim()) return { nextState: state, error: 'Supplier name is required.' };
  const id = input.id || newId('sup');
  const record = { ...input, id, name: input.name.trim() };
  return {
    nextState: {
      ...state,
      suppliers: input.id
        ? state.suppliers.map((s) => (s.id === id ? record : s))
        : [...state.suppliers, record],
    },
  };
}

export function createQuotation(
  state: PosState,
  draft: BillDraft
): Result & { quote?: Quotation } {
  const items = draft.cart.flatMap((line) => {
    const p = state.products.find((x) => x.id === line.productId);
    if (!p) return [];
    return [
      {
        productId: p.id,
        name: p.name,
        sku: p.sku,
        unit: p.unit,
        unitPriceLkr: p.priceLkr,
        unitCostLkr: p.costPriceLkr,
        quantity: line.quantity,
        lineTotalLkr: roundMoney(p.priceLkr * line.quantity),
      },
    ];
  });
  if (items.length === 0) return { nextState: state, error: 'Add items before making a quotation.' };
  const subtotalLkr = roundMoney(items.reduce((sum, i) => sum + i.lineTotalLkr, 0));
  const discountLkr = calculateDiscount(subtotalLkr, draft.discountValue, draft.discountType);
  const customer = state.customers.find((c) => c.id === draft.customerId);
  const now = new Date();
  const quote: Quotation = {
    id: newId('quo'),
    quoteNumber: `QT-${String(state.nextQuoteSeq).padStart(4, '0')}`,
    createdAt: now.toISOString(),
    validUntil: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    customerName: customer?.name || draft.customerName.trim() || 'Walk-in Customer',
    customerId: customer?.id,
    items,
    subtotalLkr,
    discountLkr,
    totalLkr: roundMoney(subtotalLkr - discountLkr),
    shopSnapshot: { ...state.settings },
  };
  return {
    quote,
    nextState: {
      ...state,
      quotations: [quote, ...state.quotations],
      nextQuoteSeq: state.nextQuoteSeq + 1,
    },
  };
}

export function holdBill(state: PosState, draft: BillDraft): Result {
  if (draft.cart.length === 0) return { nextState: state, error: 'There is nothing to hold.' };
  return {
    nextState: {
      ...state,
      heldBills: [{ id: newId('hold'), createdAt: new Date().toISOString(), draft }, ...state.heldBills],
    },
  };
}

export function removeHeldBill(state: PosState, id: string): PosState {
  return { ...state, heldBills: state.heldBills.filter((h) => h.id !== id) };
}

export function addExpense(
  state: PosState,
  params: { category: string; note: string; amountLkr: number }
): Result {
  const amount = roundMoney(params.amountLkr);
  if (!(amount > 0)) return { nextState: state, error: 'Enter the expense amount.' };
  return {
    nextState: {
      ...state,
      expenses: [
        {
          id: newId('exp'),
          createdAt: new Date().toISOString(),
          category: params.category,
          note: params.note.trim(),
          amountLkr: amount,
          recordedBy: getActiveUser(state).name,
        },
        ...state.expenses,
      ],
    },
  };
}

export interface PeriodSummary {
  salesLkr: number;
  bills: number;
  returnsLkr: number;
  netSalesLkr: number;
  grossProfitLkr: number;
  expensesLkr: number;
  netProfitLkr: number;
  creditGivenLkr: number;
  cardAndBankLkr: number;
  /** Cash sales, down payments and account collections, less cash refunds and expenses. */
  cashInDrawerLkr: number;
}

export function summarisePeriod(state: PosState, from: Date, to: Date = new Date()): PeriodSummary {
  const within = (iso: string) => {
    const t = new Date(iso).getTime();
    return t >= from.getTime() && t <= to.getTime();
  };
  const sum = <T,>(rows: T[], pick: (row: T) => number) =>
    roundMoney(rows.reduce((total, row) => total + pick(row), 0));

  const sales = state.sales.filter((s) => within(s.createdAt));
  const returns = state.returns.filter((r) => within(r.createdAt));
  const expenses = state.expenses.filter((e) => within(e.createdAt));
  const payments = state.customerPayments.filter((p) => within(p.createdAt));

  const salesLkr = sum(sales, (s) => s.totalLkr);
  const returnsLkr = sum(returns, (r) => r.amountLkr);
  const cost = sum(sales, (s) => s.items.reduce((c, i) => c + i.unitCostLkr * i.quantity, 0));
  const returnedCost = sum(returns, (r) => r.lines.reduce((c, l) => c + l.costLkr, 0));
  const netSalesLkr = roundMoney(salesLkr - returnsLkr);
  const grossProfitLkr = roundMoney(netSalesLkr - (cost - returnedCost));
  const expensesLkr = sum(expenses, (e) => e.amountLkr);
  const cashSales = sum(sales, (s) =>
    s.paymentMethod === 'cash' ? s.totalLkr : s.paymentMethod === 'credit' ? s.cashReceivedLkr : 0
  );

  return {
    salesLkr,
    bills: sales.length,
    returnsLkr,
    netSalesLkr,
    grossProfitLkr,
    expensesLkr,
    netProfitLkr: roundMoney(grossProfitLkr - expensesLkr),
    creditGivenLkr: sum(sales, (s) => s.creditLkr),
    cardAndBankLkr: sum(sales, (s) =>
      s.paymentMethod === 'card' || s.paymentMethod === 'bank' ? s.totalLkr : 0
    ),
    cashInDrawerLkr: roundMoney(
      cashSales +
        sum(payments, (p) => (p.method === 'cash' ? p.amountLkr : 0)) -
        sum(returns, (r) => r.cashRefundLkr) -
        expensesLkr
    ),
  };
}
