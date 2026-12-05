import { Product } from '../types';

export interface BarcodeResolution {
  product: Product;
  quantityToAdd: number;
  matchedAsBox: boolean;
}

/**
 * Resolves a scanned or typed barcode/SKU against the product catalog.
 * Box barcodes take precedence if matched and return boxSize pieces.
 */
export function resolveBarcodeOrSku(
  rawCode: string,
  products: Product[]
): BarcodeResolution | null {
  const code = rawCode.trim();
  if (!code) return null;
  const lower = code.toLowerCase();

  for (const product of products) {
    if (product.boxBarcode && product.boxBarcode.toLowerCase() === lower) {
      return {
        product,
        quantityToAdd: product.boxSize && product.boxSize > 0 ? product.boxSize : 1,
        matchedAsBox: true,
      };
    }
  }

  for (const product of products) {
    if (
      product.barcode.toLowerCase() === lower ||
      product.sku.toLowerCase() === lower
    ) {
      return {
        product,
        quantityToAdd: 1,
        matchedAsBox: false,
      };
    }
  }

  return null;
}

/**
 * Generates a unique internal Code 128 barcode that does not collide with existing products.
 */
export function generateUniqueInternalBarcode(products: Product[]): string {
  const existing = new Set<string>();
  for (const p of products) {
    existing.add(p.barcode.toUpperCase());
    if (p.boxBarcode) existing.add(p.boxBarcode.toUpperCase());
  }

  let seq = products.length + 101;
  while (true) {
    const candidate = `DVU-${String(seq).padStart(5, '0')}`;
    if (!existing.has(candidate)) {
      return candidate;
    }
    seq += 1;
  }
}

export function generateUniqueSku(name: string, products: Product[]): string {
  const existing = new Set(products.map((p) => p.sku.toUpperCase()));
  const slug = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 10) || 'ITEM';

  let counter = 1;
  let candidate = `HW-${slug}`;
  while (existing.has(candidate)) {
    counter += 1;
    candidate = `HW-${slug}-${counter}`;
  }
  return candidate;
}
