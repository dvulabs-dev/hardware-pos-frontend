import React from 'react';
import { PrintDocument, Quotation, Sale, ShopSnapshot } from '../types';
import { formatDateOnly, formatDateTime, formatLkr, formatQtyWithUnit } from '../utils/format';
import { BarcodeSvg } from './BarcodeSvg';
import { ShopLogo } from './ShopLogo';

const METHOD_LABEL = { cash: 'Cash', card: 'Card', bank: 'Bank transfer', credit: 'Credit' };

const PaymentLines: React.FC<{ sale: Sale }> = ({ sale }) => {
  const rows: [string, string][] = [['Paid by', METHOD_LABEL[sale.paymentMethod]]];
  if (sale.paymentMethod === 'cash') {
    rows.push(['Cash Received', formatLkr(sale.cashReceivedLkr)], ['Change', formatLkr(sale.changeLkr)]);
  }
  if (sale.paymentMethod === 'credit') {
    rows.push(['Paid now', formatLkr(sale.cashReceivedLkr)], ['Added to account', formatLkr(sale.creditLkr)]);
  }
  return (
    <>
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 text-[11px]">
          <span>{label}</span>
          <span>{value}</span>
        </div>
      ))}
    </>
  );
};

export const ThermalReceiptContent: React.FC<{
  sale: Sale;
  shopOverride?: ShopSnapshot;
  isPreview?: boolean;
}> = ({ sale, shopOverride, isPreview = false }) => {
  const shop = shopOverride || sale.shopSnapshot;

  return (
    <div
      className={
        isPreview
          ? 'mx-auto w-full max-w-[320px] rounded-xl border border-slate-200 bg-white p-4 font-mono text-xs text-slate-900 shadow-sm'
          : 'receipt-80mm'
      }
    >
      <div className="flex flex-col items-center text-center border-b border-dashed border-slate-400 pb-3">
        <div className="mb-1.5">
          <ShopLogo shop={shop} size="sm" monochrome={!isPreview} />
        </div>
        <div className="text-sm font-bold uppercase tracking-wide">{shop.shopName}</div>
        {shop.address && <div className="text-[11px] text-slate-700">{shop.address}</div>}
        {shop.contactNumber && (
          <div className="text-[11px] text-slate-700">Tel: {shop.contactNumber}</div>
        )}
      </div>

      <div className="py-2 border-b border-dashed border-slate-400 space-y-0.5 text-[11px]">
        <div className="flex justify-between">
          <span>Invoice:</span>
          <span className="font-bold">{sale.invoiceNumber}</span>
        </div>
        <div className="flex justify-between">
          <span>Date:</span>
          <span>{formatDateTime(sale.createdAt)}</span>
        </div>
        <div className="flex justify-between">
          <span>Cashier:</span>
          <span>{sale.cashierName}</span>
        </div>
        <div className="flex justify-between">
          <span>Customer:</span>
          <span>{sale.customerName}</span>
        </div>
      </div>

      <div className="py-2 border-b border-dashed border-slate-400 space-y-2">
        {sale.items.map((item, idx) => (
          <div key={`${item.productId}-${idx}`}>
            <div className="font-semibold">{item.name}</div>
            <div className="flex justify-between text-[11px]">
              <span>
                {formatQtyWithUnit(item.quantity, item.unit)} x {formatLkr(item.unitPriceLkr)}
              </span>
              <span className="font-semibold">{formatLkr(item.lineTotalLkr)}</span>
            </div>
            {item.serialNumbers && item.serialNumbers.length > 0 && (
              <div className="text-[10px] text-slate-700 mt-0.5">
                SN: {item.serialNumbers.join(', ')}
                {item.warrantyMonths ? ` (${item.warrantyMonths}-mo warranty)` : ''}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="py-2 border-b border-dashed border-slate-400 space-y-1">
        {sale.discountLkr > 0 && (
          <div className="flex justify-between text-[11px]">
            <span>Discount</span>
            <span>- {formatLkr(sale.discountLkr)}</span>
          </div>
        )}
        <div className="flex justify-between text-sm font-bold">
          <span>TOTAL</span>
          <span>{formatLkr(sale.totalLkr)}</span>
        </div>
        <PaymentLines sale={sale} />
      </div>

      <div className="pt-3 text-center text-[11px] text-slate-700 whitespace-pre-line">
        {shop.receiptFooter}
      </div>
    </div>
  );
};

export const A4InvoiceContent: React.FC<{ sale: Sale; isPreview?: boolean; quote?: Quotation }> = ({
  sale,
  isPreview = false,
  quote,
}) => {
  const shop = sale.shopSnapshot;

  return (
    <div
      className={
        isPreview
          ? 'rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-900 shadow-sm'
          : 'invoice-a4'
      }
    >
      <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
        <div className="flex items-center gap-3">
          <ShopLogo shop={shop} size="lg" />
          <div>
            <h1 className="text-xl font-bold text-slate-900">{shop.shopName}</h1>
            {shop.address && <p className="text-xs text-slate-600">{shop.address}</p>}
            {shop.contactNumber && (
              <p className="text-xs text-slate-600">Tel: {shop.contactNumber}</p>
            )}
          </div>
        </div>
        <div className="text-right">
          <div className="text-lg font-bold tracking-wide text-slate-900 uppercase">
            {quote ? 'Quotation' : 'Sales Invoice'}
          </div>
          <div className="text-sm font-semibold text-teal-700">{sale.invoiceNumber}</div>
          <div className="text-xs text-slate-600 mt-1">{formatDateOnly(sale.createdAt)}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 py-4 text-xs border-b border-slate-200">
        <div>
          <div className="font-semibold uppercase text-slate-500">Customer</div>
          <div className="mt-1 text-sm font-semibold text-slate-900">{sale.customerName}</div>
        </div>
        <div className="text-right">
          <div className="font-semibold uppercase text-slate-500">{quote ? 'Valid Until' : 'Served By'}</div>
          <div className="mt-1 text-sm font-semibold text-slate-900">
            {quote ? formatDateOnly(quote.validUntil) : sale.cashierName}
          </div>
          <div className="text-slate-500">{formatDateTime(sale.createdAt)}</div>
        </div>
      </div>

      <table className="w-full mt-4 border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-300 bg-slate-50 text-slate-600 uppercase">
            <th className="py-2.5 px-3 font-semibold">#</th>
            <th className="py-2.5 px-3 font-semibold">Item / SKU</th>
            <th className="py-2.5 px-3 font-semibold text-right">Qty & Unit</th>
            <th className="py-2.5 px-3 font-semibold text-right">Unit Price</th>
            <th className="py-2.5 px-3 font-semibold text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {sale.items.map((item, idx) => (
            <tr key={`${item.productId}-${idx}`} className="border-b border-slate-200">
              <td className="py-3 px-3 align-top text-slate-500">{idx + 1}</td>
              <td className="py-3 px-3 align-top">
                <div className="font-semibold text-slate-900">{item.name}</div>
                <div className="text-[11px] text-slate-500">SKU: {item.sku}</div>
                {item.serialNumbers && item.serialNumbers.length > 0 && (
                  <div className="mt-1 text-[11px] font-medium text-slate-700">
                    Serial No: {item.serialNumbers.join(', ')}
                    {item.warrantyMonths
                      ? ` • ${item.warrantyMonths}-month warranty`
                      : ''}
                  </div>
                )}
              </td>
              <td className="py-3 px-3 align-top text-right font-medium">
                {formatQtyWithUnit(item.quantity, item.unit)}
              </td>
              <td className="py-3 px-3 align-top text-right">
                {formatLkr(item.unitPriceLkr)}
              </td>
              <td className="py-3 px-3 align-top text-right font-semibold">
                {formatLkr(item.lineTotalLkr)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-5 flex justify-end">
        <div className="w-64 space-y-1.5 text-xs">
          {sale.discountLkr > 0 && (
            <>
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatLkr(sale.subtotalLkr)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Discount</span>
                <span>- {formatLkr(sale.discountLkr)}</span>
              </div>
            </>
          )}
          <div className="flex justify-between border-t border-slate-300 py-1 text-base font-bold text-slate-900">
            <span>Grand Total</span>
            <span>{formatLkr(sale.totalLkr)}</span>
          </div>
          {!quote && <PaymentLines sale={sale} />}
        </div>
      </div>

      <div className="mt-8 border-t border-slate-200 pt-4 text-xs text-slate-600">
        {quote ? 'This is a price estimate, not a receipt. Prices hold until the date above.' : shop.receiptFooter}
      </div>
    </div>
  );
};

/** Lays a quotation out with the invoice template. */
const quoteAsSale = (q: Quotation): Sale => ({
  ...q,
  invoiceNumber: q.quoteNumber,
  cashierName: '',
  paymentMethod: 'cash',
  cashReceivedLkr: 0,
  changeLkr: 0,
  creditLkr: 0,
});

export const PrintRoot: React.FC<{ printDoc: PrintDocument }> = ({ printDoc }) => {
  if (!printDoc) return null;

  return (
    <div className="print-only-root">
      {printDoc.kind === 'receipt' && <ThermalReceiptContent sale={printDoc.sale} />}
      {printDoc.kind === 'a4' && <A4InvoiceContent sale={printDoc.sale} />}
      {printDoc.kind === 'quote' && (
        <A4InvoiceContent sale={quoteAsSale(printDoc.quote)} quote={printDoc.quote} />
      )}
      {printDoc.kind === 'labels' && (
        <div className="label-sheet">
          {Array.from({ length: printDoc.count }).map((_, i) => (
            <div key={i} className="label-card">
              <div className="text-xs font-bold truncate">{printDoc.product.name}</div>
              <div className="text-[10px] text-slate-600">
                {printDoc.product.sku} • {formatLkr(printDoc.product.priceLkr)} / {printDoc.product.unit}
              </div>
              <div className="mt-1 flex justify-center">
                <BarcodeSvg
                  value={printDoc.product.barcode}
                  height={38}
                  width={1.4}
                  fontSize={11}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
