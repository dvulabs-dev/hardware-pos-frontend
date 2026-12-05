import { UnitType } from '../types';

export function roundQty(qty: number): number {
  return Math.round(qty * 1000) / 1000;
}

export function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export function formatLkr(amount: number): string {
  const rounded = roundMoney(amount);
  const hasDecimals = Math.abs(rounded % 1) > 0.001;
  return `LKR ${rounded.toLocaleString('en-LK', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

const UNIT_PLURALS: Record<UnitType, string> = {
  piece: 'pieces',
  metre: 'metres',
  each: 'each',
  kg: 'kg',
  litre: 'litres',
  bag: 'bags',
  roll: 'rolls',
  sheet: 'sheets',
  length: 'lengths',
  cube: 'cubes',
  packet: 'packets',
  pair: 'pairs',
};

export const UNIT_OPTIONS = Object.keys(UNIT_PLURALS) as UnitType[];

export function formatUnitLabel(unit: UnitType, qty: number): string {
  return qty === 1 ? unit : UNIT_PLURALS[unit];
}

export function formatQtyWithUnit(qty: number, unit: UnitType): string {
  const cleanQty = roundQty(qty);
  return `${cleanQty} ${formatUnitLabel(unit, cleanQty)}`;
}

export function formatPricePerUnit(priceLkr: number, unit: UnitType): string {
  return `${formatLkr(priceLkr)} / ${unit}`;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-LK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateOnly(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-LK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
}

export function addMonthsIso(iso: string, months: number): string {
  const d = new Date(iso);
  d.setMonth(d.getMonth() + months);
  return d.toISOString();
}
