import { MEDIA } from '../assets/media';
import type { BanknoteSpec, CoinSpec } from '../types';
import { CASH_BANKNOTES, CASH_COINS } from '../lib/cash';

interface CashCoinTokenProps {
  value: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export function CashCoinToken({
  value,
  size = 'md',
  showLabel = false,
  className = '',
}: CashCoinTokenProps) {
  const spec: CoinSpec =
    CASH_COINS.find((c) => c.value === value) ||
    CASH_COINS[value >= 100 ? 4 : value >= 25 ? 3 : value >= 10 ? 2 : value >= 5 ? 1 : 0];

  const dims =
    size === 'xs'
      ? 'w-7 h-7 text-[10px]'
      : size === 'sm'
      ? 'w-11 h-11 text-xs'
      : size === 'lg'
      ? 'w-28 h-28 text-2xl'
      : 'w-20 h-20 text-lg';

  const ringPad = size === 'xs' ? 'p-[2px]' : size === 'sm' ? 'p-[2px]' : 'p-[3px]';

  return (
    <div className={`inline-flex flex-col items-center gap-2 shrink-0 ${className}`}>
      <div
        className={`relative rounded-full bg-gradient-to-br ${spec.ringGradient} ${ringPad} shadow-[0_8px_24px_rgba(0,0,0,0.55),0_0_18px_rgba(59,130,246,0.28)] token-foil-sweep ${dims}`}
      >
        <div
          className={`relative w-full h-full rounded-full overflow-hidden border ${spec.rimColor} bg-[#061229] flex items-center justify-center`}
        >
          <img
            src={MEDIA.cashCoin}
            alt={`${spec.name} ${spec.value} Cash coin token`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-[1.52] brightness-105 contrast-110"
          />
          <div className={`absolute inset-0 ${spec.tintOverlay} mix-blend-color`} />
          <div className="absolute inset-0 rounded-full ring-1 ring-inset ring-white/30 bg-radial from-blue-950/65 via-transparent to-black/55" />
          <span
            className="relative z-10 font-mono-tabular font-semibold tracking-tight text-white drop-shadow-[0_2px_6px_rgba(2,6,23,0.95)]"
            aria-hidden="true"
          >
            {spec.value}
          </span>
        </div>
      </div>
      {showLabel && (
        <div className="text-center leading-tight">
          <div className="text-xs font-semibold text-slate-100 whitespace-nowrap">{spec.name}</div>
          <div className="text-[11px] text-sky-300/80 font-mono-tabular whitespace-nowrap">
            {spec.value} Cash
          </div>
        </div>
      )}
    </div>
  );
}

interface CashBanknoteTokenProps {
  value: number;
  compact?: boolean;
  className?: string;
}

export function CashBanknoteToken({
  value,
  compact = false,
  className = '',
}: CashBanknoteTokenProps) {
  const spec: BanknoteSpec =
    CASH_BANKNOTES.find((b) => b.value === value) ||
    CASH_BANKNOTES[value >= 1000 ? 3 : value >= 500 ? 2 : value >= 100 ? 1 : 0];

  return (
    <div
      className={`group relative overflow-hidden border ${spec.borderColor} bg-[#071530] shadow-[0_14px_32px_rgba(2,6,23,0.65)] token-foil-sweep ${
        compact ? 'aspect-[2.1/1] p-3' : 'aspect-[2.05/1] p-4 sm:p-5'
      } ${className}`}
    >
      {/* Generated metallic banknote artwork */}
      <img
        src={MEDIA.cashBanknote}
        alt={`${spec.name} ${spec.code} Cash banknote token`}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-80 contrast-110 saturate-125 transition-transform duration-500 group-hover:scale-[1.03]"
      />

      {/* Deep blue denomination tint + engraved guilloche layer */}
      <div
        className={`absolute inset-0 bg-gradient-to-br ${spec.accentGradient} opacity-80 mix-blend-multiply`}
      />
      <div className="absolute inset-0 banknote-engraving opacity-90" />

      {/* Inner engraved hairline border */}
      <div className="absolute inset-[6px] border border-sky-200/30 pointer-events-none" />

      {/* Translucent vertical sapphire security foil strip */}
      <div
        className="absolute top-0 bottom-0 right-[22%] w-3.5 sm:w-5 pointer-events-none opacity-80"
        style={{
          background: `linear-gradient(180deg, transparent, ${spec.foilColor}, rgba(255,255,255,0.65), ${spec.foilColor}, transparent)`,
          boxShadow: `0 0 18px ${spec.foilColor}`,
        }}
      />

      {/* Engraved banknote face */}
      <div className="relative z-10 h-full flex flex-col justify-between text-white">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[10px] sm:text-[11px] font-medium tracking-[0.14em] uppercase text-sky-200/90">
              {spec.tierLabel}
            </div>
            <div className="font-display text-sm sm:text-base font-semibold tracking-tight text-white/95">
              {spec.name}
            </div>
          </div>
          <div className="font-mono-tabular text-base sm:text-xl font-semibold leading-none text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)]">
            {spec.code}
          </div>
        </div>

        {/* Center medallion watermark */}
        <div className="flex items-center gap-3 my-auto">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border border-sky-200/45 bg-blue-950/55 overflow-hidden shrink-0 flex items-center justify-center">
            <img
              src={MEDIA.cashCoin}
              alt=""
              aria-hidden="true"
              className="w-full h-full object-cover scale-[1.55] opacity-90"
            />
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-xl sm:text-3xl leading-none tracking-tight text-white drop-shadow-[0_2px_10px_rgba(2,6,23,0.9)] font-mono-tabular">
              {spec.code}{' '}
              <span className="text-xs sm:text-sm font-medium tracking-wide text-sky-200">
                Cash
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-end justify-between gap-2">
          <div className="font-mono-tabular text-[10px] sm:text-[11px] tracking-[0.08em] text-sky-200/80">
            {spec.serial}
          </div>
          <div className="text-[10px] sm:text-[11px] font-medium text-white/90 whitespace-nowrap">
            Dreams Mint
          </div>
        </div>
      </div>
    </div>
  );
}
