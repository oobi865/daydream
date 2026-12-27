import { ArrowDownLeft, ArrowUpRight, Check, Gift, Plus } from 'lucide-react';
import type { WalletState } from '../types';
import {
  CASH_BANKNOTES,
  CASH_COINS,
  DAILY_MINT_REWARD,
  breakDownCash,
  formatCash,
} from '../lib/cash';
import { CashBanknoteToken, CashCoinToken } from './CashTokens';

interface WalletViewProps {
  wallet: WalletState;
  canClaimDaily: boolean;
  onClaimDaily: () => void;
  onMintPack: (amount: number, label: string) => void;
}

const DEMO_MINT_PACKS = [
  {
    id: 'coin-roll',
    title: 'Starter Coin Roll',
    subtitle: '4 Crest Coins · 4 builds',
    amount: 100,
    kind: 'coin' as const,
    cta: 'Mint 100 Cash',
  },
  {
    id: 'note-stack',
    title: 'Creator Note Stack',
    subtitle: '1 Sapphire Note · 20 builds',
    amount: 500,
    kind: 'note' as const,
    cta: 'Mint 500 Cash',
  },
  {
    id: 'vault-pack',
    title: 'Studio Founders Vault',
    subtitle: '2 Zenith Notes · 80 builds',
    amount: 2000,
    kind: 'note' as const,
    cta: 'Mint 2,000 Cash',
  },
];

export function WalletView({
  wallet,
  canClaimDaily,
  onClaimDaily,
  onMintPack,
}: WalletViewProps) {
  const breakdown = breakDownCash(wallet.balance);

  return (
    <div className="space-y-14">
      {/* Header Vault Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-8 bg-[#09152B] border border-sky-200/15">
          <div className="space-y-3">
            <div className="text-xs font-medium text-sky-300/90">
              Dreams Treasury · Studio Credits
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
              Your Cash Wallet
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
              Every game you generate, remix, or mash up on Daydream is powered by{' '}
              <span className="text-white font-medium">Cash</span>—our minted collection of
              sapphire coins and Dreams Reserve banknotes.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-sky-200/12 flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="text-xs text-slate-400">Available Balance</div>
              <div className="mt-1 flex items-baseline gap-3">
                <span className="font-mono-tabular text-4xl sm:text-5xl font-semibold text-white tracking-tight">
                  {wallet.balance.toLocaleString()}
                </span>
                <span className="text-base font-medium text-sky-300">Cash</span>
              </div>
            </div>

            <button
              type="button"
              disabled={!canClaimDaily}
              onClick={onClaimDaily}
              className={`inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                canClaimDaily
                  ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_24px_rgba(37,99,235,0.4)]'
                  : 'bg-[#10203E] text-slate-400 border border-sky-200/12 cursor-not-allowed'
              }`}
            >
              {canClaimDaily ? <Gift className="w-4 h-4" /> : <Check className="w-4 h-4" />}
              {canClaimDaily ? `Claim Daily +${DAILY_MINT_REWARD} Cash` : 'Daily Cash Claimed'}
            </button>
          </div>
        </div>

        {/* Featured Banknote inside the vault */}
        <div className="lg:col-span-5 flex flex-col justify-between p-6 bg-[#09152B] border border-sky-200/15">
          <div className="text-xs font-medium text-sky-300/90 mb-4">
            Flagship Issue · 500 Cash Note
          </div>
          <CashBanknoteToken value={500} className="w-full" />
          <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
            <span>New game generation: 25 Cash</span>
            <span>Remix: 10 Cash</span>
          </div>
        </div>
      </div>

      {/* Physical Token Breakdown of current balance */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-sky-200/12 pb-3">
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
            Bills &amp; Coins In Your Vault
          </h2>
          <span className="text-xs text-slate-400 font-mono-tabular">
            Automatic mint breakdown for {formatCash(wallet.balance)}
          </span>
        </div>

        {breakdown.length === 0 ? (
          <div className="p-8 bg-[#09152B] border border-sky-200/12 text-center text-sm text-slate-300">
            Your vault is empty. Claim your daily Cash reward or mint a starter pack below.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {breakdown.map((item) => (
              <div
                key={`${item.kind}-${item.value}`}
                className="p-4 bg-[#09152B] border border-sky-200/14 flex flex-col justify-between gap-4"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-200">{item.label}</span>
                  <span className="font-mono-tabular font-semibold text-sky-300">
                    ×{item.count}
                  </span>
                </div>

                <div className="flex items-center justify-center py-2">
                  {item.kind === 'note' ? (
                    <CashBanknoteToken value={item.value} compact className="w-full" />
                  ) : (
                    <CashCoinToken value={item.value} size="md" />
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400 border-t border-sky-200/10 pt-2.5 font-mono-tabular">
                  <span>{item.value} Cash each</span>
                  <span className="text-slate-200">
                    {(item.value * item.count).toLocaleString()} Cash
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Full Minted Banknotes Gallery */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-sky-200/12 pb-3">
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
            Dreams Reserve Banknotes
          </h2>
          <span className="text-xs text-slate-400">
            Engraved polymer-foil denominations
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CASH_BANKNOTES.map((note) => (
            <div key={note.value} className="space-y-2.5">
              <CashBanknoteToken value={note.value} />
              <div className="flex items-center justify-between text-xs text-slate-400 px-0.5">
                <span className="text-slate-200 font-medium">{note.name}</span>
                <span className="font-mono-tabular">
                  {note.serial} · {note.code} Cash
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Full Minted Coins Gallery */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-sky-200/12 pb-3">
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
            Cash Coins Collection
          </h2>
          <span className="text-xs text-slate-400">
            Sapphire enamel &amp; brushed platinum tokens
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
          {CASH_COINS.map((coin) => (
            <div
              key={coin.value}
              className="p-5 bg-[#09152B] border border-sky-200/14 flex flex-col items-center gap-3 text-center"
            >
              <CashCoinToken value={coin.value} size="lg" />
              <div>
                <div className="text-sm font-semibold text-white">{coin.name}</div>
                <div className="text-xs text-slate-400 mt-0.5">{coin.metalLabel}</div>
                <div className="text-xs font-mono-tabular text-sky-300 mt-1">
                  {coin.value} Cash
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Studio Demo Mint Packs */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-sky-200/12 pb-3">
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
            Mint Studio Cash Packs
          </h2>
          <span className="text-xs text-slate-400">
            Instant free studio credit bundles for creating &amp; remixing games
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {DEMO_MINT_PACKS.map((pack) => (
            <div
              key={pack.id}
              className="flex flex-col justify-between p-6 bg-[#09152B] border border-sky-200/16 gap-5"
            >
              <div className="space-y-2">
                <div className="text-xs text-sky-300 font-medium">
                  {pack.subtitle}
                </div>
                <h3 className="font-display text-xl font-bold text-white">{pack.title}</h3>
              </div>

              <div className="flex items-center justify-center py-2">
                {pack.kind === 'coin' ? (
                  <div className="flex items-center -space-x-4">
                    <CashCoinToken value={25} size="md" />
                    <CashCoinToken value={25} size="md" className="translate-y-1" />
                    <CashCoinToken value={25} size="md" />
                  </div>
                ) : (
                  <CashBanknoteToken
                    value={pack.amount >= 2000 ? 1000 : 500}
                    compact
                    className="w-full max-w-[260px]"
                  />
                )}
              </div>

              <button
                type="button"
                onClick={() => onMintPack(pack.amount, pack.title)}
                className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                {pack.cta}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Ledger History Table */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-sky-200/12 pb-3">
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
            Cash Ledger
          </h2>
          <span className="text-xs text-slate-400 font-mono-tabular">
            {wallet.transactions.length} entries
          </span>
        </div>

        <div className="overflow-x-auto border border-sky-200/14 bg-[#09152B]">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-sky-200/12 text-xs text-slate-400">
                <th className="py-3 px-4 font-medium">Activity</th>
                <th className="py-3 px-4 font-medium">Type</th>
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-200/8">
              {wallet.transactions.slice(0, 20).map((tx) => {
                const positive = tx.amount >= 0;
                return (
                  <tr key={tx.id} className="hover:bg-blue-950/35 transition-colors">
                    <td className="py-3 px-4 text-slate-100">{tx.label}</td>
                    <td className="py-3 px-4 text-xs text-slate-400 capitalize">{tx.kind}</td>
                    <td className="py-3 px-4 text-xs text-slate-400 font-mono-tabular whitespace-nowrap">
                      {new Date(tx.timestamp).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono-tabular font-semibold whitespace-nowrap ${
                        positive ? 'text-sky-300' : 'text-slate-300'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        {positive ? (
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                        )}
                        {positive ? `+${tx.amount}` : tx.amount} Cash
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
