export type Role = 'Cashier' | 'Stock Clerk' | 'Owner';

export type UnitType =
  | 'piece'
  | 'metre'
  | 'each'
  | 'kg'
  | 'litre'
  | 'bag'
  | 'roll'
  | 'sheet'
  | 'length'
  | 'cube'
  | 'packet'
  | 'pair';

export type NavTab =
  | 'home'
  | 'sell'
  | 'inventory'
  | 'suppliers'
  | 'customers'
  | 'quotes'
  | 'sales'
  | 'warranties'
  | 'reports'
  | 'settings';

export type LogoPreset = 'wrench' | 'hammer' | 'bolt' | 'none';

export type ArtKind =
  | 'bolt' | 'screw' | 'nail' | 'nut'
  | 'hammer' | 'wrench' | 'screwdriver' | 'pliers' | 'saw' | 'tape' | 'trowel'
  | 'drill' | 'grinder'
  | 'cable' | 'bulb' | 'switch' | 'socket'
  | 'elbow' | 'pipe' | 'tap' | 'tank'
  | 'paint' | 'brush' | 'roller' | 'tube'
  | 'cement' | 'sand' | 'brick' | 'rebar' | 'sheet' | 'wire'
  | 'helmet' | 'gloves' | 'goggles'
  | 'lock' | 'hinge' | 'box';

export interface Product {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  boxBarcode?: string;
  boxSize?: number;
  unit: UnitType;
  allowDecimal: boolean;
  priceLkr: number;
  costPriceLkr: number;
  stock: number;
  reorderLevel: number;
  requiresSerial: boolean;
  warrantyMonths: number;
  category: string;
  supplierId?: string;
  art?: ArtKind;
  imageDataUrl?: string | null;
  archived?: boolean;
  isSeed?: boolean;
}

export interface CartItem {
  productId: string;
  quantity: number;
  serialNumbers: string[];
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  unit: UnitType;
  type: 'opening' | 'sale' | 'receive' | 'return' | 'adjust';
  delta: number;
  balanceAfter: number;
  reference: string;
  actorName: string;
  actorRole: Role;
  createdAt: string;
}

export interface ShopSnapshot {
  shopName: string;
  logoDataUrl: string | null;
  logoPreset: LogoPreset;
  contactNumber: string;
  address: string;
  receiptFooter: string;
}

export type PaymentMethod = 'cash' | 'card' | 'bank' | 'credit';

export interface SaleItemSnapshot {
  productId: string;
  name: string;
  sku: string;
  unit: UnitType;
  unitPriceLkr: number;
  unitCostLkr: number;
  quantity: number;
  lineTotalLkr: number;
  returnedQty?: number;
  serialNumbers?: string[];
  warrantyMonths?: number;
}

export interface Sale {
  id: string;
  invoiceNumber: string;
  createdAt: string;
  cashierName: string;
  customerName: string;
  customerId?: string;
  items: SaleItemSnapshot[];
  subtotalLkr: number;
  discountLkr: number;
  totalLkr: number;
  paymentMethod: PaymentMethod;
  cashReceivedLkr: number;
  changeLkr: number;
  /** Amount added to the customer's account for credit sales. */
  creditLkr: number;
  shopSnapshot: ShopSnapshot;
}

export interface SaleReturn {
  id: string;
  returnNumber: string;
  saleId: string;
  invoiceNumber: string;
  createdAt: string;
  customerName: string;
  lines: { productId: string; name: string; unit: UnitType; quantity: number; amountLkr: number; costLkr: number }[];
  reason: string;
  /** Total value of the returned goods. */
  amountLkr: number;
  /** Portion taken off the customer's account; the rest is handed back in cash. */
  accountCreditLkr: number;
  cashRefundLkr: number;
  recordedBy: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  type: 'Retail' | 'Contractor';
  creditLimitLkr: number;
  balanceLkr: number;
}

export interface CustomerPayment {
  id: string;
  customerId: string;
  amountLkr: number;
  method: 'cash' | 'card' | 'bank';
  note: string;
  createdAt: string;
  recordedBy: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
}

export interface Quotation {
  id: string;
  quoteNumber: string;
  createdAt: string;
  validUntil: string;
  customerName: string;
  customerId?: string;
  items: SaleItemSnapshot[];
  subtotalLkr: number;
  discountLkr: number;
  totalLkr: number;
  convertedInvoice?: string;
  shopSnapshot: ShopSnapshot;
}

export interface HeldBill {
  id: string;
  createdAt: string;
  draft: BillDraft;
}

/** The bill currently being prepared at the counter. */
export interface BillDraft {
  cart: CartItem[];
  customerId: string;
  customerName: string;
  discountValue: string;
  discountType: 'amount' | 'percent';
  quoteId?: string;
}

export interface Expense {
  id: string;
  createdAt: string;
  category: string;
  note: string;
  amountLkr: number;
  recordedBy: string;
}

export interface WarrantyClaim {
  id: string;
  createdAt: string;
  issue: string;
  resolution: string;
  recordedBy: string;
}

export interface WarrantyRecord {
  id: string;
  serialNumber: string;
  productId: string;
  productName: string;
  invoiceNumber: string;
  saleDate: string;
  warrantyEndDate: string;
  customerName: string;
  claims: WarrantyClaim[];
}

export interface DemoUser {
  id: string;
  name: string;
  role: Role;
  active: boolean;
}

export interface PosState {
  products: Product[];
  stockMovements: StockMovement[];
  sales: Sale[];
  returns: SaleReturn[];
  customers: Customer[];
  customerPayments: CustomerPayment[];
  suppliers: Supplier[];
  quotations: Quotation[];
  heldBills: HeldBill[];
  expenses: Expense[];
  warranties: WarrantyRecord[];
  users: DemoUser[];
  settings: ShopSnapshot;
  activeRole: Role;
  activeUserId: string;
  nextInvoiceSeq: number;
  nextQuoteSeq: number;
  nextReturnSeq: number;
}

export type PrintDocument =
  | { kind: 'receipt'; sale: Sale }
  | { kind: 'a4'; sale: Sale }
  | { kind: 'quote'; quote: Quotation }
  | { kind: 'labels'; product: Product; count: number }
  | null;
