import { CurrencyBourse } from '../types/chroniques';

/**
 * Économie simplifiée de Gringotts (Base 10) :
 * 1 Gallion d'Or (po) = 10 Mornilles d'Argent (pa)
 * 1 Mornille d'Argent (pa) = 10 Noises de Bronze (pc)
 * Soit 1 Gallion = 100 Noises
 */
export const NOISES_PER_MORNILLE = 10;
export const MORNILLES_PER_GALLION = 10;
export const NOISES_PER_GALLION = NOISES_PER_MORNILLE * MORNILLES_PER_GALLION; // 100

export function bourseToNoises(b?: Partial<CurrencyBourse> | null): number {
  const g = Math.max(0, Math.floor(Number(b?.po) || 0));
  const m = Math.max(0, Math.floor(Number(b?.pa) || 0));
  const n = Math.max(0, Math.floor(Number(b?.pc) || 0));
  return g * NOISES_PER_GALLION + m * NOISES_PER_MORNILLE + n;
}

export function noisesToBourse(totalNoises: number): CurrencyBourse {
  const safe = Math.max(0, Math.floor(totalNoises));
  const po = Math.floor(safe / NOISES_PER_GALLION);
  const rem = safe % NOISES_PER_GALLION;
  const pa = Math.floor(rem / NOISES_PER_MORNILLE);
  const pc = rem % NOISES_PER_MORNILLE;
  return { po, pa, pc };
}

export function normalizeWizardingBourse(b?: Partial<CurrencyBourse> | null): CurrencyBourse {
  return noisesToBourse(bourseToNoises(b));
}

export function addWizardingBourse(
  current: CurrencyBourse,
  delta: Partial<CurrencyBourse>
): CurrencyBourse {
  const total = bourseToNoises(current) + bourseToNoises(delta);
  return noisesToBourse(total);
}

export function subtractWizardingBourse(
  current: CurrencyBourse,
  cost: Partial<CurrencyBourse>
): { ok: boolean; next: CurrencyBourse } {
  const curNoises = bourseToNoises(current);
  const costNoises = bourseToNoises(cost);
  if (costNoises > curNoises) {
    return { ok: false, next: current };
  }
  return { ok: true, next: noisesToBourse(curNoises - costNoises) };
}

export function formatWizardingBourse(b?: Partial<CurrencyBourse> | null): string {
  const norm = normalizeWizardingBourse(b);
  const parts: string[] = [];
  if (norm.po > 0) parts.push(`${norm.po} G`);
  if (norm.pa > 0) parts.push(`${norm.pa} M`);
  if (norm.pc > 0 || parts.length === 0) parts.push(`${norm.pc} N`);
  return parts.join(' · ');
}
