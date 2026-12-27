import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Loader2,
  Menu,
  Search,
  Wand2,
  X,
} from 'lucide-react';
import { MEDIA } from './assets/media';
import { BUILTIN_GAMES } from './data/builtinGames';
import {
  CREATE_GAME_COST,
  DAILY_MINT_REWARD,
  INITIAL_CASH_BALANCE,
  PUBLISH_BONUS,
  REMIX_GAME_COST,
  formatCash,
} from './lib/cash';
import type {
  CashTxKind,
  GameGenre,
  GameItem,
  NavSection,
  WalletState,
} from './types';
import { CashBanknoteToken, CashCoinToken } from './components/CashTokens';
import { GameCard } from './components/GameCard';
import { GamePlayerModal } from './components/GamePlayerModal';
import { WalletView } from './components/WalletView';
import { MashupLab } from './components/MashupLab';
import { WebGameSearch } from './components/WebGameSearch';

const STORAGE_WALLET = 'daydream_wallet_v1';
const STORAGE_CUSTOM_GAMES = 'daydream_custom_games_v1';
const STORAGE_LIKES = 'daydream_likes_v1';

const GENRE_FILTERS: Array<'All' | GameGenre> = [
  'All',
  'Mashups',
  'Arcade',
  'Action',
  'Puzzle',
  'Strategy',
];

const STARTER_PROMPTS = [
  'Gravity-flipping cobalt marble runner across floating glass sky towers with Cash coin rings',
  'Tactical ice-chess arena where captured pieces explode into shockwaves and bonus tiles',
  'Fast top-down submarine treasure dash collecting glowing blue banknotes while dodging sonar mines',
  'Minimalist rhythm brick-breaker where every blue bounce plays a rising synth chord',
];

const STYLE_OPTIONS = [
  'Sapphire Arcade',
  'Voxel Sky',
  'Glass Minimal',
  'Midnight Action',
];

const MODE_OPTIONS = ['Solo Endless', 'Score Attack', 'Zen Sandbox'];

function createDefaultWallet(): WalletState {
  return {
    balance: INITIAL_CASH_BALANCE,
    lastDailyClaim: null,
    claimedPlayRewards: [],
    transactions: [
      {
        id: 'welcome-grant',
        kind: 'minted',
        label: 'Welcome grant from Dreams Reserve',
        amount: INITIAL_CASH_BALANCE,
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function App() {
  const [section, setSection] = useState<NavSection>('studio');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [wallet, setWallet] = useState<WalletState>(() =>
    loadJson<WalletState>(STORAGE_WALLET, createDefaultWallet())
  );
  const [customGames, setCustomGames] = useState<GameItem[]>(() =>
    loadJson<GameItem[]>(STORAGE_CUSTOM_GAMES, [])
  );
  const [likedIds, setLikedIds] = useState<string[]>(() =>
    loadJson<string[]>(STORAGE_LIKES, [])
  );

  // Prompt Studio state
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState(STYLE_OPTIONS[0]);
  const [mode, setMode] = useState(MODE_OPTIONS[0]);
  const [genreHint, setGenreHint] = useState<'Auto' | GameGenre>('Auto');
  const [remixSource, setRemixSource] = useState<GameItem | null>(null);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Storefront search & filters
  const [exploreTab, setExploreTab] = useState<'catalog' | 'google'>('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [genreFilter, setGenreFilter] = useState<'All' | GameGenre>('All');

  // Active game modal
  const [playingGame, setPlayingGame] = useState<GameItem | null>(null);

  // Toast notification
  const [toast, setToast] = useState<{ message: string; accent?: 'blue' | 'error' } | null>(null);
  const toastTimer = useRef<number | null>(null);
  const promptInputRef = useRef<HTMLTextAreaElement>(null);

  const showToast = useCallback((message: string, accent: 'blue' | 'error' = 'blue') => {
    setToast({ message, accent });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_WALLET, JSON.stringify(wallet));
    } catch {
      // Ignore storage quota errors
    }
  }, [wallet]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CUSTOM_GAMES, JSON.stringify(customGames));
    } catch {
      // Ignore storage quota errors
    }
  }, [customGames]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LIKES, JSON.stringify(likedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [likedIds]);

  const recordCashTx = useCallback(
    (delta: number, label: string, kind: CashTxKind, extra?: Partial<WalletState>) => {
      setWallet((prev) => ({
        ...prev,
        ...extra,
        balance: Math.max(0, prev.balance + delta),
        transactions: [
          {
            id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            kind,
            label,
            amount: delta,
            timestamp: new Date().toISOString(),
          },
          ...prev.transactions,
        ].slice(0, 60),
      }));
    },
    []
  );

  const canClaimDaily = useMemo(() => {
    if (!wallet.lastDailyClaim) return true;
    const today = new Date().toISOString().slice(0, 10);
    return wallet.lastDailyClaim !== today;
  }, [wallet.lastDailyClaim]);

  const handleClaimDaily = useCallback(() => {
    if (!canClaimDaily) return;
    const today = new Date().toISOString().slice(0, 10);
    recordCashTx(DAILY_MINT_REWARD, 'Daily Dreams Mint claim', 'daily', {
      lastDailyClaim: today,
    });
    showToast(`Claimed +${DAILY_MINT_REWARD} Cash into your vault`);
  }, [canClaimDaily, recordCashTx, showToast]);

  const handleMintPack = useCallback(
    (amount: number, label: string) => {
      recordCashTx(amount, `Minted ${label}`, 'minted');
      showToast(`Minted +${amount.toLocaleString()} Cash to your wallet`);
    },
    [recordCashTx, showToast]
  );

  const handleToggleLike = useCallback((id: string) => {
    setLikedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleClaimPlayReward = useCallback(
    (game: GameItem) => {
      setWallet((prev) => {
        if (prev.claimedPlayRewards.includes(game.id)) return prev;
        return {
          ...prev,
          balance: prev.balance + game.playReward,
          claimedPlayRewards: [...prev.claimedPlayRewards, game.id],
          transactions: [
            {
              id: `play-${Date.now()}`,
              kind: 'earned' as const,
              label: `Played ${game.title}`,
              amount: game.playReward,
              timestamp: new Date().toISOString(),
            },
            ...prev.transactions,
          ].slice(0, 60),
        };
      });
      showToast(`Earned +${game.playReward} Cash for playing ${game.title}`);
    },
    [showToast]
  );

  const handlePublishGame = useCallback(
    (game: GameItem) => {
      setCustomGames((prev) =>
        prev.map((g) => (g.id === game.id ? { ...g, isPublished: true } : g))
      );
      setPlayingGame((prev) => (prev && prev.id === game.id ? { ...prev, isPublished: true } : prev));
      recordCashTx(PUBLISH_BONUS, `Published ${game.title} to Explore`, 'earned');
      showToast(`Published to Explore · +${PUBLISH_BONUS} Cash bonus`);
    },
    [recordCashTx, showToast]
  );

  const handleDeleteCustomGame = useCallback(
    (id: string) => {
      setCustomGames((prev) => prev.filter((g) => g.id !== id));
      showToast('Removed game from your library');
    },
    [showToast]
  );

  const handleStartRemix = useCallback((game: GameItem) => {
    setRemixSource(game);
    setPrompt(`Remix "${game.title}": `);
    setGenreHint(game.genre);
    setSection('studio');
    setGenError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => promptInputRef.current?.focus(), 220);
  }, []);

  const handleBuildMashup = useCallback((mashupPrompt: string) => {
    setRemixSource(null);
    setPrompt(mashupPrompt);
    setGenreHint('Mashups');
    setSection('studio');
    setGenError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => promptInputRef.current?.focus(), 220);
  }, []);

  const handleBuildInspired = useCallback(
    (inspiredPrompt: string, titleHint: string) => {
      setRemixSource(null);
      setPrompt(inspiredPrompt);
      setGenreHint('Auto');
      setSection('studio');
      setGenError(null);
      showToast(`Loaded prompt inspired by ${titleHint}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      window.setTimeout(() => promptInputRef.current?.focus(), 220);
    },
    [showToast]
  );

  const activeCost = remixSource ? REMIX_GAME_COST : CREATE_GAME_COST;

  const handleGenerate = async () => {
    const cleanPrompt = prompt.trim();
    if (cleanPrompt.length < 4) {
      setGenError('Describe the game you want to create in a sentence or two.');
      return;
    }

    if (wallet.balance < activeCost) {
      setGenError(
        `You need ${activeCost} Cash to build this game. Visit your Wallet to claim daily Cash or mint a free pack.`
      );
      return;
    }

    setGenError(null);
    setGenerating(true);

    // Deduct Cash upfront; refund automatically if server fails
    recordCashTx(
      -activeCost,
      remixSource ? `Remixed ${remixSource.title}` : 'Single-prompt game build',
      'spent'
    );

    try {
      const response = await fetch('/api/games/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: cleanPrompt,
          style,
          mode,
          genreHint,
          remixOf: remixSource?.title,
          remixHtml: remixSource?.html,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not generate your game. Please try again.');
      }

      const newGame: GameItem = {
        id: `dream-${Date.now()}`,
        title: data.title,
        tagline: data.tagline,
        genre: data.genre,
        author: 'You',
        plays: 1,
        likes: 0,
        controls: data.controls,
        howToPlay: data.howToPlay,
        paletteAccent: data.paletteAccent || '#3B82F6',
        proceduralCover: 'generated',
        versionLabel: remixSource ? 'remix' : 'v1',
        createdAt: new Date().toISOString().slice(0, 10),
        promptUsed: cleanPrompt,
        isUserCreated: true,
        isPublished: false,
        playReward: 10,
        html: data.html,
      };

      setCustomGames((prev) => [newGame, ...prev]);
      setPlayingGame(newGame);
      setPrompt('');
      setRemixSource(null);
      showToast(`Created "${newGame.title}" — ready to play`);
    } catch (err: any) {
      const msg = err?.message || 'Generation failed. Your Cash has been refunded.';
      setGenError(msg);
      recordCashTx(activeCost, 'Refund for interrupted build', 'refund');
      showToast(`Refunded +${activeCost} Cash`, 'error');
    } finally {
      setGenerating(false);
    }
  };

  // All catalog games (builtin + published user games)
  const exploreGames = useMemo(() => {
    const publishedCustom = customGames.filter((g) => g.isPublished);
    return [...publishedCustom, ...BUILTIN_GAMES];
  }, [customGames]);

  const filteredExploreGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return exploreGames.filter((game) => {
      if (genreFilter !== 'All' && game.genre !== genreFilter) return false;
      if (!q) return true;
      return (
        game.title.toLowerCase().includes(q) ||
        game.tagline.toLowerCase().includes(q) ||
        game.genre.toLowerCase().includes(q) ||
        game.author.toLowerCase().includes(q)
      );
    });
  }, [exploreGames, genreFilter, searchQuery]);

  const savedFavorites = useMemo(() => {
    const allMap = new Map<string, GameItem>();
    [...customGames, ...BUILTIN_GAMES].forEach((g) => allMap.set(g.id, g));
    return likedIds.map((id) => allMap.get(id)).filter(Boolean) as GameItem[];
  }, [customGames, likedIds]);

  const navItems: Array<{ id: NavSection; label: string }> = [
    { id: 'studio', label: 'Studio' },
    { id: 'explore', label: 'Explore' },
    { id: 'mashups', label: 'Mashups' },
    { id: 'wallet', label: 'Wallet' },
    { id: 'library', label: 'Library' },
  ];

  const jumpToStudio = () => {
    setSection('studio');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => promptInputRef.current?.focus(), 200);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#050B18] text-slate-50">
      {/* Top Bar Contract: [Wordmark] — [5 Nav Links] — [1 Primary Action] */}
      <header className="sticky top-0 z-40 h-16 border-b border-sky-200/12 bg-[#050B18]/88 backdrop-blur-md">
        <div className="max-w-[1320px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => {
              setSection('studio');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display text-xl font-extrabold tracking-tight text-white hover:text-sky-200 transition-colors whitespace-nowrap shrink-0"
          >
            Daydream
          </button>

          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
            aria-label="Primary navigation"
          >
            {navItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-white' : 'hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[2px] h-[2px] bg-sky-400" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={jumpToStudio}
              className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
            >
              New Game
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 text-slate-200 border border-sky-200/18 bg-[#09152B]"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-sky-200/14 bg-[#071124] px-4 py-4 space-y-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setMobileMenuOpen(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`block w-full text-left py-2.5 px-3 text-sm font-medium ${
                  section === item.id
                    ? 'bg-blue-600/25 text-white border border-sky-300/30'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={jumpToStudio}
              className="w-full mt-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500"
            >
              New Game
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* STUDIO (Landing + Prompt Builder + Featured Storefront) */}
        {section === 'studio' && (
          <>
            {/* Cinematic Hero with Single-Prompt Studio */}
            <section className="relative border-b border-sky-200/12 overflow-hidden">
              <img
                src={MEDIA.heroArena}
                alt="Floating sapphire citadel world crafted for Daydream by Dreams"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-center opacity-50"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#050B18]/78 via-[#050B18]/72 to-[#050B18]" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#050B18]/90 via-[#050B18]/45 to-[#050B18]/80" />

              <div className="relative z-10 max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-14 sm:pb-20">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-end">
                  {/* Left: Headline + Prompt Box */}
                  <div className="lg:col-span-8 space-y-6">
                    <div className="space-y-3">
                      <p className="text-xs sm:text-sm font-medium text-sky-300">
                        Daydream by Dreams · Single-Prompt Game Studio
                      </p>
                      <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.05] text-balance max-w-3xl">
                        Describe a game. Play it in one click.
                      </h1>
                      <p className="text-base sm:text-lg text-slate-200/90 max-w-2xl leading-relaxed">
                        Create custom games from a single prompt, fuse worlds together in the
                        Mashup Lab, and spend minted Cash coins and banknotes inside your studio.
                      </p>
                    </div>

                    {/* Composer */}
                    <div className="bg-[#081328]/92 backdrop-blur-md border border-sky-300/24 p-4 sm:p-5 shadow-[0_24px_64px_rgba(2,6,23,0.65)] space-y-4">
                      {remixSource && (
                        <div className="flex items-center justify-between gap-3 pb-3 border-b border-sky-200/14 text-xs">
                          <span className="text-sky-200">
                            Remixing <strong className="text-white">{remixSource.title}</strong> ·{' '}
                            {REMIX_GAME_COST} Cash
                          </span>
                          <button
                            type="button"
                            onClick={() => setRemixSource(null)}
                            className="text-slate-400 hover:text-white underline underline-offset-2"
                          >
                            Cancel remix
                          </button>
                        </div>
                      )}

                      <div>
                        <label htmlFor="game-prompt" className="sr-only">
                          Game prompt
                        </label>
                        <textarea
                          ref={promptInputRef}
                          id="game-prompt"
                          rows={3}
                          value={prompt}
                          onChange={(e) => {
                            setPrompt(e.target.value);
                            if (genError) setGenError(null);
                          }}
                          placeholder="Describe your game... e.g. A fast sky-glider racer over glowing blue glass canyons where you flip gravity to collect Cash coins"
                          className="w-full resize-none bg-[#040A17] border border-sky-200/18 px-4 py-3 text-sm sm:text-base text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none leading-relaxed"
                        />
                      </div>

                      {/* Options & Submit */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <select
                            aria-label="Visual style"
                            value={style}
                            onChange={(e) => setStyle(e.target.value)}
                            className="px-3 py-2 text-xs font-medium text-slate-100 bg-[#0D1E3D] border border-sky-200/18 focus:border-sky-400 focus:outline-none"
                          >
                            {STYLE_OPTIONS.map((opt) => (
                              <option key={opt} value={opt} className="bg-[#071124]">
                                {opt}
                              </option>
                            ))}
                          </select>

                          <select
                            aria-label="Game mode"
                            value={mode}
                            onChange={(e) => setMode(e.target.value)}
                            className="px-3 py-2 text-xs font-medium text-slate-100 bg-[#0D1E3D] border border-sky-200/18 focus:border-sky-400 focus:outline-none"
                          >
                            {MODE_OPTIONS.map((opt) => (
                              <option key={opt} value={opt} className="bg-[#071124]">
                                {opt}
                              </option>
                            ))}
                          </select>

                          <select
                            aria-label="Genre"
                            value={genreHint}
                            onChange={(e) => setGenreHint(e.target.value as 'Auto' | GameGenre)}
                            className="px-3 py-2 text-xs font-medium text-slate-100 bg-[#0D1E3D] border border-sky-200/18 focus:border-sky-400 focus:outline-none"
                          >
                            <option value="Auto" className="bg-[#071124]">
                              Auto Genre
                            </option>
                            {GENRE_FILTERS.filter((g) => g !== 'All').map((g) => (
                              <option key={g} value={g} className="bg-[#071124]">
                                {g}
                              </option>
                            ))}
                          </select>
                        </div>

                        <button
                          type="button"
                          disabled={generating}
                          onClick={handleGenerate}
                          className="inline-flex items-center justify-center gap-2.5 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:bg-blue-900/70 disabled:cursor-wait transition-colors whitespace-nowrap shrink-0 shadow-[0_0_24px_rgba(37,99,235,0.45)]"
                        >
                          {generating ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Building game...
                            </>
                          ) : (
                            <>
                              <Wand2 className="w-4 h-4" />
                              Build Game ({activeCost} Cash)
                            </>
                          )}
                        </button>
                      </div>

                      {genError && (
                        <div className="p-3 text-xs text-red-200 bg-red-950/55 border border-red-400/35">
                          {genError}
                        </div>
                      )}

                      {/* Quick starter prompts */}
                      <div className="pt-2 border-t border-sky-200/10 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                        <span className="text-slate-400 shrink-0">Try:</span>
                        {STARTER_PROMPTS.slice(0, 3).map((starter, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setPrompt(starter)}
                            className="text-left text-sky-200/90 hover:text-white underline decoration-sky-400/40 underline-offset-4 transition-colors truncate max-w-[260px]"
                          >
                            {starter}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right: Live Cash Balance & Token Preview Card */}
                  <div className="lg:col-span-4 bg-[#081328]/90 backdrop-blur-md border border-sky-300/22 p-5 sm:p-6 flex flex-col justify-between gap-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-medium text-sky-300">Cash Balance</div>
                        <div className="mt-1 font-mono-tabular text-3xl font-semibold text-white tracking-tight">
                          {wallet.balance.toLocaleString()}{' '}
                          <span className="text-sm font-medium text-sky-200">Cash</span>
                        </div>
                      </div>
                      <CashCoinToken value={25} size="sm" />
                    </div>

                    <CashBanknoteToken value={100} compact className="w-full" />

                    <div className="flex items-center justify-between gap-3 pt-1">
                      {canClaimDaily ? (
                        <button
                          type="button"
                          onClick={handleClaimDaily}
                          className="flex-1 py-2.5 px-3 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors whitespace-nowrap"
                        >
                          Claim +{DAILY_MINT_REWARD} Daily Cash
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSection('wallet')}
                          className="flex-1 py-2.5 px-3 text-xs font-semibold text-sky-100 bg-[#0F234A] hover:bg-blue-600 border border-sky-200/20 transition-colors whitespace-nowrap"
                        >
                          View Coins &amp; Notes
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSection('wallet')}
                        className="py-2.5 px-3 text-xs font-medium text-sky-200 hover:text-white border border-sky-200/18 transition-colors whitespace-nowrap"
                      >
                        Wallet
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Featured Storefront Catalog (Melty-style instant play grid) */}
            <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-sky-200/12 pb-5">
                <div className="space-y-1.5">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                    Play &amp; Remix Featured Games
                  </h2>
                  <p className="text-sm text-slate-400">
                    Launch instantly in your browser, earn Cash rewards on your first play, or remix
                    any title with a new prompt.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1 bg-[#09152B] border border-sky-200/14 p-1 self-start md:self-auto">
                  {GENRE_FILTERS.map((genre) => (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => setGenreFilter(genre)}
                      className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        genreFilter === genre
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {genre}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredExploreGames.slice(0, 6).map((game) => (
                  <GameCard
                    key={game.id}
                    game={game}
                    liked={likedIds.includes(game.id)}
                    onPlay={setPlayingGame}
                    onRemix={handleStartRemix}
                    onToggleLike={handleToggleLike}
                  />
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setExploreTab('catalog');
                    setSection('explore');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-sky-300 hover:text-white transition-colors"
                >
                  Browse full catalog
                  <ArrowRight className="w-4 h-4" />
                </button>
                <div className="flex flex-wrap items-center gap-6">
                  <button
                    type="button"
                    onClick={() => {
                      setExploreTab('google');
                      setSection('explore');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-2 text-sm font-medium text-sky-200 hover:text-white transition-colors"
                  >
                    Search popular games on Google
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSection('mashups');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
                  >
                    Open Mashup Lab
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </section>

            {/* Dreams Reserve Cash Token Showcase Strip */}
            <section className="border-t border-sky-200/12 bg-[#071126]">
              <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="text-xs font-medium text-sky-300">Dreams Currency</div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                      Minted Cash Coins &amp; Banknotes
                    </h2>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      Every credit in Daydream is represented as a physical-inspired sapphire coin
                      or Dreams Reserve banknote. Earn them by playing and publishing, or mint
                      extra packs in your wallet.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSection('wallet');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors self-start sm:self-auto whitespace-nowrap"
                  >
                    Open Wallet ({formatCash(wallet.balance)})
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <CashBanknoteToken value={100} compact />
                    <CashBanknoteToken value={500} compact />
                  </div>
                  <div className="lg:col-span-6 flex flex-wrap items-center justify-around gap-5 p-6 bg-[#09152B] border border-sky-200/14">
                    <CashCoinToken value={1} size="md" showLabel />
                    <CashCoinToken value={5} size="md" showLabel />
                    <CashCoinToken value={10} size="md" showLabel />
                    <CashCoinToken value={25} size="md" showLabel />
                    <CashCoinToken value={100} size="md" showLabel />
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {/* EXPLORE */}
        {section === 'explore' && (
          <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 border-b border-sky-200/12 pb-6">
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-sky-300">Daydream Discovery</div>
                <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
                  Explore Games &amp; Search Google
                </h1>
              </div>

              <div className="flex items-center gap-1 bg-[#09152B] border border-sky-200/16 p-1 self-start md:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setExploreTab('catalog')}
                  className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    exploreTab === 'catalog'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Daydream Games ({exploreGames.length})
                </button>
                <button
                  type="button"
                  onClick={() => setExploreTab('google')}
                  className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    exploreTab === 'google'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Search Google
                </button>
              </div>
            </div>

            {exploreTab === 'google' ? (
              <WebGameSearch onBuildInspired={handleBuildInspired} />
            ) : (
              <>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-1 bg-[#09152B] border border-sky-200/14 p-1 w-fit">
                    {GENRE_FILTERS.map((genre) => (
                      <button
                        key={genre}
                        type="button"
                        onClick={() => setGenreFilter(genre)}
                        className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          genreFilter === genre
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {genre}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-full md:w-80">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search ready-to-play games..."
                      className="w-full pl-9 pr-4 py-2.5 text-sm text-white placeholder:text-slate-400 bg-[#09152B] border border-sky-200/18 focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                </div>

                {filteredExploreGames.length === 0 ? (
                  <div className="p-12 bg-[#09152B] border border-sky-200/14 text-center space-y-4">
                    <p className="text-sm text-slate-300">
                      No built-in games match “{searchQuery}”. You can search Google for it instead.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setExploreTab('google')}
                        className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500"
                      >
                        Search Google
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setGenreFilter('All');
                        }}
                        className="px-4 py-2 text-xs font-medium text-sky-100 border border-sky-200/20 bg-[#0B1730]"
                      >
                        Reset Filters
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredExploreGames.map((game) => (
                      <GameCard
                        key={game.id}
                        game={game}
                        liked={likedIds.includes(game.id)}
                        onPlay={setPlayingGame}
                        onRemix={handleStartRemix}
                        onToggleLike={handleToggleLike}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* MASHUPS */}
        {section === 'mashups' && (
          <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <MashupLab games={exploreGames} onBuildMashup={handleBuildMashup} />
          </section>
        )}

        {/* WALLET */}
        {section === 'wallet' && (
          <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <WalletView
              wallet={wallet}
              canClaimDaily={canClaimDaily}
              onClaimDaily={handleClaimDaily}
              onMintPack={handleMintPack}
            />
          </section>
        )}

        {/* LIBRARY */}
        {section === 'library' && (
          <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-sky-200/12 pb-6">
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-sky-300">Saved in Browser</div>
                <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
                  Your Game Library
                </h1>
              </div>
              <button
                type="button"
                onClick={jumpToStudio}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 self-start sm:self-auto whitespace-nowrap"
              >
                <Wand2 className="w-4 h-4" />
                Create New Game
              </button>
            </div>

            <div className="space-y-5">
              <h2 className="font-display text-xl font-bold text-white">
                Created by You ({customGames.length})
              </h2>
              {customGames.length === 0 ? (
                <div className="p-10 bg-[#09152B] border border-sky-200/14 text-center space-y-3">
                  <p className="text-sm text-slate-300">
                    Games you generate from a single prompt will appear here automatically.
                  </p>
                  <button
                    type="button"
                    onClick={jumpToStudio}
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500"
                  >
                    Build Your First Game
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {customGames.map((game) => (
                    <GameCard
                      key={game.id}
                      game={game}
                      liked={likedIds.includes(game.id)}
                      onPlay={setPlayingGame}
                      onRemix={handleStartRemix}
                      onToggleLike={handleToggleLike}
                      showDelete
                      onDelete={handleDeleteCustomGame}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-5">
              <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-sky-300" />
                Liked &amp; Saved ({savedFavorites.length})
              </h2>
              {savedFavorites.length === 0 ? (
                <div className="p-8 bg-[#09152B] border border-sky-200/14 text-center text-sm text-slate-400">
                  Heart any game in Explore to bookmark it here for one-click access.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {savedFavorites.map((game) => (
                    <GameCard
                      key={game.id}
                      game={game}
                      liked
                      onPlay={setPlayingGame}
                      onRemix={handleStartRemix}
                      onToggleLike={handleToggleLike}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-sky-200/12 bg-[#040914] mt-auto">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="font-display text-lg font-bold tracking-tight text-white">
              Daydream <span className="font-normal text-sky-300/90">by Dreams</span>
            </div>
            <p className="text-xs text-slate-400">
              Single-prompt game creation studio and Cash token economy.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-white transition-colors"
              >
                {item.label}
              </button>
            ))}
            <span>© 2026 Dreams</span>
          </div>
        </div>
      </footer>

      {/* Playable Game Modal */}
      {playingGame && (
        <GamePlayerModal
          game={playingGame}
          liked={likedIds.includes(playingGame.id)}
          canClaimReward={!wallet.claimedPlayRewards.includes(playingGame.id)}
          onClose={() => setPlayingGame(null)}
          onToggleLike={handleToggleLike}
          onClaimPlayReward={handleClaimPlayReward}
          onRemix={handleStartRemix}
          onPublish={playingGame.isUserCreated ? handlePublishGame : undefined}
        />
      )}

      {/* Subtle Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 text-xs font-semibold shadow-2xl border ${
            toast.accent === 'error'
              ? 'bg-red-950/95 border-red-400/45 text-red-100'
              : 'bg-[#0B1E42]/95 border-sky-300/45 text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default App;
