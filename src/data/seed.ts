import { ArtKind, PosState, Product, Sale, ShopSnapshot, UnitType } from '../types';

type Row = [
  name: string,
  category: string,
  art: ArtKind,
  unit: UnitType,
  price: number,
  stock: number,
  reorder: number,
  supplier: string,
  extra?: Partial<Product>,
];

// The first four rows keep fixed ids, SKUs and barcodes used by the demo script and tests.
const CATALOGUE: Row[] = [
  ['M8 bolt', 'Fasteners', 'bolt', 'piece', 35, 240, 100, 'sup-fix', { id: 'prod-bolt-m8', sku: 'HW-BOLT-M8', barcode: '4791001000011', boxBarcode: '4791001000018', boxSize: 100 }],
  ['Electrical cable', 'Electrical', 'cable', 'metre', 160, 100, 30, 'sup-elec', { id: 'prod-cable', sku: 'HW-CABLE-25', barcode: '4791001000028' }],
  ['Cordless drill', 'Power Tools', 'drill', 'each', 18000, 3, 2, 'sup-tool', { id: 'prod-drill', sku: 'HW-DRILL-18V', barcode: '4791001000035', requiresSerial: true, warrantyMonths: 12 }],
  ['PVC elbow', 'Plumbing', 'elbow', 'each', 90, 50, 20, 'sup-pipe', { id: 'prod-elbow', sku: 'HW-PVC-ELBOW', barcode: '4791001000042' }],

  ['Wood screw 2 inch', 'Fasteners', 'screw', 'piece', 8, 1800, 500, 'sup-fix', { boxSize: 200 }],
  ['Wire nails 3 inch', 'Fasteners', 'nail', 'kg', 620, 45.5, 15, 'sup-fix'],
  ['Hex nut M8', 'Fasteners', 'nut', 'piece', 10, 640, 200, 'sup-fix', { boxSize: 100 }],

  ['Claw hammer 16oz', 'Hand Tools', 'hammer', 'each', 1450, 18, 5, 'sup-tool'],
  ['Adjustable spanner 10 inch', 'Hand Tools', 'wrench', 'each', 1850, 11, 4, 'sup-tool'],
  ['Screwdriver set (6 pcs)', 'Hand Tools', 'screwdriver', 'packet', 1250, 14, 5, 'sup-tool'],
  ['Combination pliers', 'Hand Tools', 'pliers', 'each', 980, 16, 5, 'sup-tool'],
  ['Hand saw 18 inch', 'Hand Tools', 'saw', 'each', 1350, 9, 4, 'sup-tool'],
  ['Measuring tape 5m', 'Hand Tools', 'tape', 'each', 650, 25, 8, 'sup-tool'],
  ['Mason trowel', 'Hand Tools', 'trowel', 'each', 520, 4, 6, 'sup-tool'],

  ['Angle grinder 850W', 'Power Tools', 'grinder', 'each', 14500, 5, 2, 'sup-tool', { requiresSerial: true, warrantyMonths: 6 }],

  ['LED bulb 12W', 'Electrical', 'bulb', 'each', 450, 85, 24, 'sup-elec'],
  ['Wall switch 1 gang', 'Electrical', 'switch', 'each', 380, 60, 20, 'sup-elec'],
  ['Socket outlet 13A', 'Electrical', 'socket', 'each', 790, 34, 12, 'sup-elec'],

  ['PVC pipe 1/2 inch (13ft)', 'Plumbing', 'pipe', 'length', 780, 70, 25, 'sup-pipe'],
  ['Brass water tap', 'Plumbing', 'tap', 'each', 1650, 22, 8, 'sup-pipe'],
  ['Water tank 1000L', 'Plumbing', 'tank', 'each', 32500, 2, 2, 'sup-pipe'],
  ['PVC solvent cement 100g', 'Plumbing', 'tube', 'each', 320, 40, 12, 'sup-pipe'],

  ['Emulsion paint white 4L', 'Paint', 'paint', 'each', 6200, 20, 6, 'sup-paint'],
  ['Enamel paint black 1L', 'Paint', 'paint', 'each', 2150, 15, 5, 'sup-paint'],
  ['Wall putty 20kg', 'Paint', 'cement', 'bag', 3400, 12, 5, 'sup-paint'],
  ['Paint brush 4 inch', 'Paint', 'brush', 'each', 420, 48, 15, 'sup-paint'],
  ['Paint roller 9 inch', 'Paint', 'roller', 'each', 850, 19, 6, 'sup-paint'],
  ['Silicone sealant', 'Paint', 'tube', 'each', 880, 3, 10, 'sup-paint'],

  ['Cement 50kg', 'Building', 'cement', 'bag', 2350, 140, 40, 'sup-build'],
  ['River sand', 'Building', 'sand', 'cube', 24000, 6.5, 2, 'sup-build'],
  ['Metal 3/4 inch', 'Building', 'sand', 'cube', 17500, 4, 2, 'sup-build'],
  ['Cement block 4 inch', 'Building', 'brick', 'piece', 95, 900, 300, 'sup-build'],
  ['Steel bar 10mm (6m)', 'Building', 'rebar', 'length', 1980, 110, 40, 'sup-build'],
  ['Binding wire', 'Building', 'wire', 'kg', 640, 32, 10, 'sup-build'],
  ['Roofing sheet 8ft', 'Roofing', 'sheet', 'sheet', 3850, 55, 20, 'sup-build'],
  ['Roofing screw', 'Roofing', 'screw', 'piece', 18, 1200, 400, 'sup-fix', { boxSize: 250 }],

  ['Safety helmet', 'Safety', 'helmet', 'each', 1150, 13, 5, 'sup-tool'],
  ['Work gloves', 'Safety', 'gloves', 'pair', 280, 60, 20, 'sup-tool'],
  ['Safety goggles', 'Safety', 'goggles', 'each', 390, 0, 8, 'sup-tool'],

  ['Padlock 50mm', 'Locks & Fittings', 'lock', 'each', 1190, 27, 8, 'sup-fix'],
  ['Door hinge 4 inch', 'Locks & Fittings', 'hinge', 'pair', 460, 44, 15, 'sup-fix'],
];

const DECIMAL_UNITS: UnitType[] = ['metre', 'kg', 'cube'];

function buildProducts(): Product[] {
  return CATALOGUE.map(([name, category, art, unit, price, stock, reorder, supplierId, extra], i) => {
    const code = `4791001${String(100000 + i).padStart(6, '0')}`;
    const sku = `HW-${art.toUpperCase()}-${String(i + 1).padStart(3, '0')}`;
    return {
      id: `prod-${i + 1}`,
      name,
      sku,
      barcode: code,
      boxBarcode: extra?.boxSize ? `B${code}` : undefined,
      unit,
      allowDecimal: DECIMAL_UNITS.includes(unit),
      priceLkr: price,
      costPriceLkr: Math.round(price * 0.76),
      stock,
      reorderLevel: reorder,
      requiresSerial: false,
      warrantyMonths: 0,
      category,
      supplierId,
      art,
      imageDataUrl: null,
      isSeed: true,
      ...extra,
    };
  });
}

export function createSeedState(): PosState {
  const now = Date.now();
  const daysAgo = (days: number) => new Date(now - days * 24 * 60 * 60 * 1000).toISOString();
  const openingDate = daysAgo(60);
  const prevSaleDate = daysAgo(45);
  const prevWarrantyEnd = new Date(prevSaleDate);
  prevWarrantyEnd.setMonth(prevWarrantyEnd.getMonth() + 12);

  const settings: ShopSnapshot = {
    shopName: 'Sri Construction',
    logoDataUrl: null,
    logoPreset: 'wrench',
    contactNumber: '',
    address: 'Kandy - Colombo Rd, Molagoda 71000',
    receiptFooter: 'Thank you for shopping with us! Goods sold are returnable within 7 days with original bill.',
  };

  const products = buildProducts();

  const stockMovements = products
    .filter((p) => p.stock > 0)
    .map((p, i) => ({
      id: `mov-open-${i + 1}`,
      productId: p.id,
      productName: p.name,
      unit: p.unit,
      type: 'opening' as const,
      delta: p.stock,
      balanceAfter: p.stock,
      reference: 'Opening demo stock',
      actorName: 'Ruwan Silva',
      actorRole: 'Owner' as const,
      createdAt: openingDate,
    }));

  const seededSale: Sale = {
    id: 'sale-seed-1',
    invoiceNumber: 'INV-0001',
    createdAt: prevSaleDate,
    cashierName: 'Kasun Fernando',
    customerName: 'Nimal Perera',
    customerId: 'cus-nimal',
    items: [
      {
        productId: 'prod-drill',
        name: 'Cordless drill',
        sku: 'HW-DRILL-18V',
        unit: 'each',
        unitPriceLkr: 18000,
        unitCostLkr: 13680,
        quantity: 1,
        lineTotalLkr: 18000,
        serialNumbers: ['DRL-2026-0841'],
        warrantyMonths: 12,
      },
    ],
    subtotalLkr: 18000,
    discountLkr: 0,
    totalLkr: 18000,
    paymentMethod: 'cash',
    cashReceivedLkr: 20000,
    changeLkr: 2000,
    creditLkr: 0,
    shopSnapshot: { ...settings },
  };

  return {
    products,
    stockMovements,
    sales: [seededSale],
    returns: [],
    customers: [
      { id: 'cus-nimal', name: 'Nimal Perera', phone: '077 123 4567', address: 'Kadawatha', type: 'Retail', creditLimitLkr: 25000, balanceLkr: 0 },
      { id: 'cus-sunil', name: 'Sunil Constructions', phone: '071 555 8890', address: 'Ragama', type: 'Contractor', creditLimitLkr: 250000, balanceLkr: 68500 },
      { id: 'cus-ajith', name: 'Ajith Bandara (Mason)', phone: '076 222 3141', address: 'Kiribathgoda', type: 'Contractor', creditLimitLkr: 50000, balanceLkr: 12400 },
    ],
    customerPayments: [],
    suppliers: [
      { id: 'sup-tool', name: 'Colombo Tool Traders', contactPerson: 'Mahesh', phone: '011 243 1100' },
      { id: 'sup-fix', name: 'Island Fasteners', contactPerson: 'Rizwan', phone: '011 267 4522' },
      { id: 'sup-elec', name: 'BrightLine Electricals', contactPerson: 'Dinusha', phone: '011 290 7733' },
      { id: 'sup-pipe', name: 'AquaFlow Pipes', contactPerson: 'Chamara', phone: '011 255 9081' },
      { id: 'sup-paint', name: 'ColourHouse Distributors', contactPerson: 'Shani', phone: '011 271 6640' },
      { id: 'sup-build', name: 'Rock & Steel Suppliers', contactPerson: 'Prasad', phone: '033 222 4815' },
    ],
    quotations: [],
    heldBills: [],
    expenses: [],
    warranties: [
      {
        id: 'war-seed-1',
        serialNumber: 'DRL-2026-0841',
        productId: 'prod-drill',
        productName: 'Cordless drill',
        invoiceNumber: 'INV-0001',
        saleDate: prevSaleDate,
        warrantyEndDate: prevWarrantyEnd.toISOString(),
        customerName: 'Nimal Perera',
        claims: [],
      },
    ],
    users: [
      { id: 'user-cashier', name: 'Kasun Fernando', role: 'Cashier', active: true },
      { id: 'user-clerk', name: 'Saman Kumara', role: 'Stock Clerk', active: true },
      { id: 'user-owner', name: 'Ruwan Silva', role: 'Owner', active: true },
    ],
    settings,
    activeRole: 'Owner',
    activeUserId: 'user-owner',
    nextInvoiceSeq: 2,
    nextQuoteSeq: 1,
    nextReturnSeq: 1,
  };
}
