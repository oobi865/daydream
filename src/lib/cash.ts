import type { BanknoteSpec, CoinSpec } from '../types';

export const CREATE_GAME_COST = 25;
export const REMIX_GAME_COST = 10;
export const DAILY_MINT_REWARD = 50;
export const PUBLISH_BONUS = 20;
export const INITIAL_CASH_BALANCE = 275;

export const CASH_COINS: CoinSpec[] = [
  {
    value: 1,
    name: 'Spark Coin',
    metalLabel: 'Brushed Silver',
    ringGradient: 'from-slate-200 via-slate-400 to-slate-600',
    tintOverlay: 'bg-slate-400/15',
    rimColor: 'border-slate-300/70',
  },
  {
    value: 5,
    name: 'Drift Coin',
    metalLabel: 'Frost Cobalt',
    ringGradient: 'from-sky-200 via-sky-400 to-blue-700',
    tintOverlay: 'bg-sky-500/20',
    rimColor: 'border-sky-300/80',
  },
  {
    value: 10,
    name: 'Pulse Coin',
    metalLabel: 'Electric Azure',
    ringGradient: 'from-blue-200 via-blue-500 to-indigo-800',
    tintOverlay: 'bg-blue-500/25',
    rimColor: 'border-blue-300/85',
  },
  {
    value: 25,
    name: 'Crest Coin',
    metalLabel: 'Royal Sapphire',
    ringGradient: 'from-cyan-200 via-blue-400 to-blue-900',
    tintOverlay: 'bg-blue-700/25',
    rimColor: 'border-cyan-200/85',
  },
  {
    value: 100,
    name: 'Sovereign Coin',
    metalLabel: 'Platinum Blue',
    ringGradient: 'from-white via-sky-300 to-blue-700',
    tintOverlay: 'bg-indigo-500/20',
    rimColor: 'border-white/90',
  },
];

export const CASH_BANKNOTES: BanknoteSpec[] = [
  {
    value: 50,
    code: '50',
    name: 'Mist Note',
    serial: 'DR-0050-A',
    tierLabel: 'Dreams Reserve',
    accentGradient: 'from-sky-900/90 via-blue-900/75 to-slate-950/90',
    foilColor: 'rgba(125, 211, 252, 0.5)',
    borderColor: 'border-sky-300/45',
  },
  {
    value: 100,
    code: '100',
    name: 'Cobalt Note',
    serial: 'DR-0100-B',
    tierLabel: 'Dreams Reserve',
    accentGradient: 'from-blue-900/92 via-blue-800/75 to-slate-950/92',
    foilColor: 'rgba(96, 165, 250, 0.55)',
    borderColor: 'border-blue-300/50',
  },
  {
    value: 500,
    code: '500',
    name: 'Sapphire Note',
    serial: 'DR-0500-C',
    tierLabel: 'Creator Series',
    accentGradient: 'from-indigo-950/92 via-blue-700/75 to-sky-950/95',
    foilColor: 'rgba(147, 197, 253, 0.65)',
    borderColor: 'border-cyan-200/55',
  },
  {
    value: 1000,
    code: '1,000',
    name: 'Zenith Note',
    serial: 'DR-1000-X',
    tierLabel: 'Founders Issue',
    accentGradient: 'from-slate-900/92 via-blue-600/65 to-indigo-950/95',
    foilColor: 'rgba(224, 242, 254, 0.72)',
    borderColor: 'border-white/60',
  },
];

export interface CashBreakdownItem {
  kind: 'note' | 'coin';
  value: number;
  count: number;
  label: string;
}

export function breakDownCash(total: number): CashBreakdownItem[] {
  let remaining = Math.max(0, Math.floor(total));
  const result: CashBreakdownItem[] = [];

  const units: Array<{ kind: 'note' | 'coin'; value: number; label: string }> = [
    { kind: 'note', value: 1000, label: 'Zenith Note' },
    { kind: 'note', value: 500, label: 'Sapphire Note' },
    { kind: 'note', value: 100, label: 'Cobalt Note' },
    { kind: 'note', value: 50, label: 'Mist Note' },
    { kind: 'coin', value: 25, label: 'Crest Coin' },
    { kind: 'coin', value: 10, label: 'Pulse Coin' },
    { kind: 'coin', value: 5, label: 'Drift Coin' },
    { kind: 'coin', value: 1, label: 'Spark Coin' },
  ];

  for (const unit of units) {
    if (remaining >= unit.value) {
      const count = Math.floor(remaining / unit.value);
      remaining -= count * unit.value;
      result.push({ ...unit, count });
    }
  }

  return result;
}

export function formatCash(amount: number): string {
  return `${Math.floor(amount).toLocaleString()} Cash`;
}
