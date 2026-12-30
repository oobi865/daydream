import { useEffect, useMemo, useState } from 'react';
import {
  Compass, Hammer, Search, Shuffle, Sparkles, Play, GitFork, Heart, Share2, X,
  Plus, Send, Lock, Globe, Coins, Loader2, Gamepad2, Flame, Clock, Trophy, Users, History, Home,
} from 'lucide-react';

type Game = {
  id: string; title: string; tagline: string; genre: string; creator: string;
  likes: number; plays: number; createdAt: number; isPublic: boolean;
  accent: string; controls?: string; howToPlay?: string; html?: string; seedPrompt: string;
};
type Msg = { role: 'user' | 'ai'; text: string };

const GENRES = ['All', 'Arcade', 'Action', 'Puzzle', 'Strategy', 'Mashups'];
const TABS = [
  { id: 'foryou', label: 'For You', icon: Sparkles },
  { id: 'new', label: 'New', icon: Clock },
  { id: 'hot', label: 'Hot', icon: Flame },
  { id: 'top', label: 'Top', icon: Trophy },
  { id: 'multi', label: 'Multiplayer', icon: Users },
  { id: 'played', label: 'Played', icon: History },
] as const;

const REFERENCES = [
  { name: 'Platformer', prompt: 'A tight side-scrolling platformer with double jump and moving platforms', hue: 220 },
  { name: 'Space Shooter', prompt: 'A vertical space shooter with waves of enemies and power-ups', hue: 260 },
  { name: 'Block Puzzle', prompt: 'A falling-block puzzle game with line clears and combos', hue: 190 },
  { name: 'Endless Runner', prompt: 'An endless runner dodging obstacles at increasing speed', hue: 30 },
  { name: 'Tower Defense', prompt: 'A small tower defense game with three tower types', hue: 140 },
  { name: 'Snake Mashup', prompt: 'A snake game mashed up with a bullet-hell shooter', hue: 330 },
  { name: 'Racing', prompt: 'A top-down drift racing game with laps and a timer', hue: 0 },
  { name: 'Brick Breaker', prompt: 'A neon brick breaker with multiball and lasers', hue: 280 },
];

const SEED: Game[] = REFERENCES.map((r, i) => ({
  id: `seed-${i}`, title: ['Sky Hopper', 'Nova Swarm', 'Stackfall', 'Dash Rush', 'Gridguard', 'Viper Storm', 'Drift Kings', 'Neon Smash'][i],
  tagline: r.prompt, genre: ['Arcade', 'Action', 'Puzzle', 'Arcade', 'Strategy', 'Mashups', 'Action', 'Arcade'][i],
  creator: ['pixelpip', 'orbit', 'tetra', 'zoom', 'castle', 'mixmaster', 'tirez', 'glow'][i],
  likes: 40 + i * 37, plays: 300 + i * 211, createdAt: Date.now() - i * 3.6e6, isPublic: true,
  accent: `hsl(${r.hue} 85% 60%)`, seedPrompt: r.prompt,
}));

const load = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };
const ERR_HOOK = `<script>window.addEventListener('error',function(e){parent.postMessage({type:'daydream-error',message:String(e.message)},'*')});window.addEventListener('unhandledrejection',function(e){parent.postMessage({type:'daydream-error',message:String(e.reason)},'*')});</script>`;
const withHook = (html?: string) => (html ? html.replace(/<head[^>]*>/i, (m) => m + ERR_HOOK) : html);

function Thumb({ g, className = '' }: { g: Pick<Game, 'title' | 'accent'>; className?: string }) {
  return (
    <div className={`relative overflow-hidden ${className}`}
      style={{ background: `radial-gradient(circle at 30% 20%, ${g.accent}, transparent 60%), linear-gradient(135deg,#1b1b24,#0b0b0f)` }}>
      <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'linear-gradient(#ffffff14 1px,transparent 1px),linear-gradient(90deg,#ffffff14 1px,transparent 1px)', backgroundSize: '16px 16px' }} />
      <Gamepad2 className="absolute bottom-3 right-3 h-6 w-6 text-white/70" />
    </div>
  );
}

export function App() {
  const [view, setView] = useState<'discover' | 'build'>('discover');
  const [games, setGames] = useState<Game[]>(() => load('dd.games', SEED));
  const [played, setPlayed] = useState<string[]>(() => load('dd.played', []));
  const [liked, setLiked] = useState<string[]>(() => load('dd.liked', []));
  const [credits, setCredits] = useState<number>(() => load('dd.credits', 100));
  const [onboarded, setOnboarded] = useState<boolean>(() => load('dd.onboarded', false));
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('foryou');
  const [genre, setGenre] = useState('All');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Game | null>(null);
  const [playing, setPlaying] = useState<Game | null>(null);
  const [topUp, setTopUp] = useState(false);
  const [toast, setToast] = useState('');
  const [packs, setPacks] = useState<{ id: string; name: string; credits: number; price: string; checkoutUrl: string }[]>([]);
  const [tallyId, setTallyId] = useState<string | null>(null);
  const [payId, setPayId] = useState('');
  const [feedback, setFeedback] = useState(false);
  useEffect(() => {
    fetch('/api/credits/packs').then((r) => r.json()).then((d) => { setPacks(d.packs || []); setTallyId(d.tallyFormId); }).catch(() => {});
    const p = new URLSearchParams(location.search).get('payment_id');
    if (p) { setPayId(p); setTopUp(true); }
  }, []);
  async function claim() {
    try {
      const r = await fetch('/api/credits/claim', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ paymentId: payId }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setCredits((c) => c + d.credits); setPayId(''); setTopUp(false); setToast(`+${d.credits} credits added`);
      history.replaceState(null, '', location.pathname);
    } catch (e: any) { setToast(e.message || 'Could not redeem'); }
  }

  // build state
  const [current, setCurrent] = useState<Game | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [prompt, setPrompt] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [fixTries, setFixTries] = useState(0);
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type !== 'daydream-error' || !current?.html || busy || fixTries >= 2) return;
      setFixTries((n) => n + 1);
      autoFix(String(e.data.message || 'Unknown error').slice(0, 500));
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [current, busy, fixTries]);

  useEffect(() => save('dd.games', games), [games]);
  useEffect(() => save('dd.played', played), [played]);
  useEffect(() => save('dd.liked', liked), [liked]);
  useEffect(() => save('dd.credits', credits), [credits]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(''), 2200); return () => clearTimeout(t); } }, [toast]);

  const myProjects = games.filter((g) => g.creator === 'you');
  const COST = current ? 5 : 10;

  const feed = useMemo(() => {
    let list = games.filter((g) => g.isPublic || g.creator === 'you');
    if (genre !== 'All') list = list.filter((g) => g.genre === genre);
    if (q.trim()) { const s = q.toLowerCase(); list = list.filter((g) => (g.title + g.tagline + g.creator).toLowerCase().includes(s)); }
    if (tab === 'new') list = [...list].sort((a, b) => b.createdAt - a.createdAt);
    if (tab === 'hot') list = [...list].sort((a, b) => b.plays - a.plays);
    if (tab === 'top') list = [...list].sort((a, b) => b.likes - a.likes);
    if (tab === 'multi') list = list.filter((g) => /multi|versus|co-?op/i.test(g.tagline));
    if (tab === 'played') list = list.filter((g) => played.includes(g.id));
    return list;
  }, [games, genre, q, tab, played]);

  function play(g: Game) {
    setPlayed((p) => [g.id, ...p.filter((x) => x !== g.id)]);
    setGames((all) => all.map((x) => (x.id === g.id ? { ...x, plays: x.plays + 1 } : x)));
    if (g.html) setPlaying(g); else remix(g, true);
  }
  function remix(g: Game, buildNow = false) {
    setOpen(null); setView('build'); setCurrent(null);
    setMsgs([{ role: 'ai', text: `Remixing “${g.title}”. Describe what to change, or just press Send.` }]);
    setPrompt(buildNow ? g.seedPrompt : `${g.seedPrompt}, but `);
  }

  async function send() {
    const text = prompt.trim();
    if (text.length < 4 || busy) return;
    if (credits < COST) { setTopUp(true); return; }
    setBusy(true); setPrompt(''); setFixTries(0);
    setMsgs((m) => [...m, { role: 'user', text }]);
    try {
      const res = await fetch('/api/games/generate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: text, remixOf: current?.title, remixHtml: current?.html }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Generation failed');
      const g: Game = {
        id: current?.id ?? `g-${Date.now()}`, title: data.title, tagline: data.tagline, genre: data.genre,
        creator: 'you', likes: current?.likes ?? 0, plays: current?.plays ?? 0, createdAt: Date.now(),
        isPublic: current?.isPublic ?? false, accent: data.paletteAccent, controls: data.controls,
        howToPlay: data.howToPlay, html: data.html, seedPrompt: text,
      };
      setCurrent(g); setCredits((c) => c - COST);
      setGames((all) => [g, ...all.filter((x) => x.id !== g.id)]);
      setMsgs((m) => [...m, { role: 'ai', text: `Built “${g.title}”. ${g.howToPlay ?? ''} Ask for changes anytime.` }]);
    } catch (e: any) {
      setMsgs((m) => [...m, { role: 'ai', text: `⚠️ ${e.message}` }]);
    } finally { setBusy(false); }
  }

  async function autoFix(error: string) {
    if (!current) return;
    setBusy(true);
    setMsgs((m) => [...m, { role: 'ai', text: `Found a bug (${error.slice(0, 80)}). Fixing it for free…` }]);
    try {
      const res = await fetch('/api/games/generate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: `Fix this runtime error without changing the gameplay: ${error}`, remixOf: current.title, remixHtml: current.html }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Fix failed');
      const g = { ...current, html: data.html, controls: data.controls, howToPlay: data.howToPlay };
      setCurrent(g); setGames((all) => all.map((x) => (x.id === g.id ? g : x)));
      setMsgs((m) => [...m, { role: 'ai', text: 'Fixed. Give it another try.' }]);
    } catch (e: any) {
      setMsgs((m) => [...m, { role: 'ai', text: `⚠️ Auto-fix failed: ${e.message}` }]);
    } finally { setBusy(false); }
  }

  function publish() {
    if (!current) return;
    const g = { ...current, isPublic: true };
    setCurrent(g); setGames((all) => all.map((x) => (x.id === g.id ? g : x)));
    setConfirmPublish(false); setToast('Published to Discover');
  }

  return (
    <div className="flex h-screen bg-[#0b0b0f] text-white font-sans antialiased">
      {/* Sidebar */}
      <aside className="hidden md:flex w-60 flex-col border-r border-white/5 bg-[#0e0e13] p-4 gap-1">
        <div className="mb-6 flex items-center gap-2 px-2 text-2xl font-black tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#4f7cff] motion-safe:animate-pulse">☁</span> daydream
        </div>
        <NavBtn icon={Compass} active={view === 'discover'} onClick={() => setView('discover')}>Discover</NavBtn>
        <NavBtn icon={Hammer} active={view === 'build'} onClick={() => { setView('build'); setCurrent(null); setMsgs([]); }}>Build</NavBtn>
        <div className="mt-6 px-2 text-xs uppercase tracking-wider text-white/40">My Projects</div>
        <div className="flex-1 overflow-auto">
          {myProjects.length === 0 && <p className="px-2 py-2 text-sm text-white/40">Nothing yet — build your first game.</p>}
          {myProjects.map((g) => (
            <button key={g.id} onClick={() => { setCurrent(g); setView('build'); setMsgs([{ role: 'ai', text: `Editing “${g.title}”.` }]); }}
              className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm hover:bg-white/5">
              <span className="h-6 w-6 rounded-lg" style={{ background: g.accent }} /> <span className="truncate">{g.title}</span>
              {!g.isPublic && <Lock className="ml-auto h-3 w-3 text-white/40" />}
            </button>
          ))}
        </div>
      </aside>

      <main className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex items-center gap-3 border-b border-white/5 px-5 py-3">
          <div className="flex flex-1 items-center gap-2 rounded-full bg-[#17171d] px-4 py-2">
            <Search className="h-4 w-4 text-white/40" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setView('discover'); }} placeholder="Search games, creators…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-white/40" />
          </div>
          <button onClick={() => setTopUp(true)} className="flex items-center gap-1.5 rounded-full bg-[#17171d] px-3 py-2 text-sm hover:bg-white/10">
            <Coins className="h-4 w-4 text-yellow-300" /> {credits}
          </button>
          <button onClick={() => setView('build')} className="flex items-center gap-1.5 rounded-full bg-[#4f7cff] px-4 py-2 text-sm font-semibold hover:brightness-110">
            <Plus className="h-4 w-4" /> Create
          </button>
          {tallyId && <button onClick={() => setFeedback(true)} className="rounded-full bg-[#17171d] px-3 py-2 text-sm hover:bg-white/10">Feedback</button>}
          <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[#4f7cff] to-fuchsia-500 text-sm font-bold">Y</div>
        </header>

        {view === 'discover' ? (
          <div className="flex-1 overflow-auto px-5 py-5">
            <div className="flex flex-wrap items-center gap-2">
              {TABS.map((t) => (
                <button key={t.id} onClick={() => setTab(t.id)}
                  className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm transition ${tab === t.id ? 'bg-white text-black' : 'bg-[#17171d] text-white/70 hover:text-white'}`}>
                  <t.icon className="h-4 w-4" /> {t.label}
                </button>
              ))}
              <button onClick={() => feed.length && setOpen(feed[Math.floor(Math.random() * feed.length)])}
                className="ml-auto flex items-center gap-1.5 rounded-full bg-[#17171d] px-4 py-1.5 text-sm hover:bg-white/10">
                <Shuffle className="h-4 w-4 motion-safe:group-hover:rotate-180" /> Randomize
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {GENRES.map((gn) => (
                <button key={gn} onClick={() => setGenre(gn)}
                  className={`rounded-full border px-3 py-1 text-xs ${genre === gn ? 'border-[#4f7cff] text-[#8fa9ff]' : 'border-white/10 text-white/50 hover:text-white'}`}>{gn}</button>
              ))}
            </div>
            {feed.length === 0 ? (
              <div className="mt-20 text-center text-white/40">No games here yet.</div>
            ) : (
              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {feed.map((g) => (
                  <div key={g.id} className="group overflow-hidden rounded-2xl bg-[#17171d] ring-1 ring-white/5 transition motion-safe:hover:-translate-y-1 hover:ring-[#4f7cff]/50">
                    <button onClick={() => setOpen(g)} className="block w-full"><Thumb g={g} className="aspect-video" /></button>
                    <div className="flex items-center gap-2 p-3">
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold">{g.title}</div>
                        <div className="text-xs text-white/50">@{g.creator} · {g.plays} plays · ♥ {g.likes}</div>
                      </div>
                      <button onClick={() => remix(g)} className="flex items-center gap-1 rounded-full bg-white/5 px-3 py-1.5 text-xs hover:bg-white/10"><GitFork className="h-3.5 w-3.5" /> Remix</button>
                      <button onClick={() => play(g)} className="grid h-8 w-8 place-items-center rounded-full bg-[#4f7cff]"><Play className="h-4 w-4 fill-white" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-1 overflow-hidden">
            {/* Chat column */}
            <div className="flex w-full flex-col lg:w-[420px] lg:border-r lg:border-white/5">
              <div className="flex-1 space-y-3 overflow-auto p-4">
                {msgs.length === 0 && (
                  <>
                    <h2 className="text-xl font-bold">Start from a reference</h2>
                    <div className="grid grid-cols-2 gap-3">
                      {REFERENCES.map((r) => (
                        <button key={r.name} onClick={() => setPrompt(r.prompt)}
                          className="overflow-hidden rounded-2xl bg-[#17171d] text-left ring-1 ring-white/5 hover:ring-[#4f7cff]/60">
                          <Thumb g={{ title: r.name, accent: `hsl(${r.hue} 85% 60%)` }} className="aspect-[3/4]" />
                          <div className="flex items-center justify-between p-2 text-sm"><span>{r.name}</span><Plus className="h-4 w-4 text-white/50" /></div>
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {msgs.map((m, i) => (
                  <div key={i} className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${m.role === 'user' ? 'ml-auto bg-[#4f7cff]' : 'bg-[#17171d] text-white/90'}`}>{m.text}</div>
                ))}
                {busy && <div className="flex items-center gap-2 text-sm text-white/50"><Loader2 className="h-4 w-4 animate-spin" /> Dreaming up your game…</div>}
              </div>
              <div className="border-t border-white/5 p-3">
                <div className="rounded-2xl bg-[#17171d] p-3 ring-1 ring-white/5 focus-within:ring-[#4f7cff]/60">
                  <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
                    placeholder={current ? 'Describe a change… (e.g. add a boss fight)' : 'Describe the game you want to build…'}
                    className="w-full resize-none bg-transparent text-sm outline-none placeholder:text-white/40" />
                  <div className="flex items-center gap-2">
                    <button onClick={() => setIsPublic((v) => !v)} className="flex items-center gap-1 rounded-full bg-white/5 px-3 py-1 text-xs">
                      {isPublic ? <Globe className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />} {isPublic ? 'Public' : 'Private'}
                    </button>
                    <span className="ml-auto text-xs text-white/40">{COST} credits</span>
                    <button onClick={send} disabled={busy || prompt.trim().length < 4}
                      className="grid h-9 w-9 place-items-center rounded-full bg-[#4f7cff] disabled:opacity-40"><Send className="h-4 w-4" /></button>
                  </div>
                </div>
              </div>
            </div>
            {/* Preview */}
            <div className="hidden flex-1 flex-col lg:flex">
              <div className="flex items-center gap-2 border-b border-white/5 px-4 py-2 text-sm">
                <span className="font-semibold">{current?.title ?? 'Preview'}</span>
                {current?.controls && <span className="text-white/40">· {current.controls}</span>}
                {current && !current.isPublic && (
                  <button onClick={() => (isPublic ? setConfirmPublish(true) : setToast('Switch to Public to publish'))}
                    className="ml-auto rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-black">Publish</button>
                )}
                {current?.isPublic && <span className="ml-auto flex items-center gap-1 text-xs text-emerald-400"><Globe className="h-3.5 w-3.5" /> Live on Discover</span>}
              </div>
              {current?.html ? (
                <iframe title="preview" sandbox="allow-scripts" srcDoc={withHook(current.html)} className="flex-1 bg-black" />
              ) : (
                <div className="grid flex-1 place-items-center text-white/30"><div className="text-center"><Gamepad2 className="mx-auto mb-2 h-10 w-10" />Your game will appear here</div></div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Game detail modal */}
      {open && (
        <Modal onClose={() => setOpen(null)}>
          <Thumb g={open} className="aspect-video rounded-2xl" />
          <div className="mt-4 flex items-start gap-3">
            <div className="flex-1">
              <h3 className="text-2xl font-bold">{open.title}</h3>
              <p className="text-sm text-white/50">by @{open.creator} · {open.genre}</p>
            </div>
            <button onClick={() => setLiked((l) => (l.includes(open.id) ? l.filter((x) => x !== open.id) : [...l, open.id]))}
              className={`grid h-10 w-10 place-items-center rounded-full bg-white/5 ${liked.includes(open.id) ? 'text-pink-400' : ''}`}>
              <Heart className={`h-5 w-5 ${liked.includes(open.id) ? 'fill-pink-400' : ''}`} />
            </button>
            <button onClick={() => { navigator.clipboard?.writeText(`${location.origin}/game/${open.id}`); setToast('Link copied'); }}
              className="grid h-10 w-10 place-items-center rounded-full bg-white/5"><Share2 className="h-5 w-5" /></button>
          </div>
          <p className="mt-3 text-white/80">{open.tagline}</p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button onClick={() => { const g = open; setOpen(null); play(g); }} className="flex items-center justify-center gap-2 rounded-full bg-[#4f7cff] py-3 font-semibold"><Play className="h-5 w-5 fill-white" /> Play</button>
            <button onClick={() => remix(open)} className="flex items-center justify-center gap-2 rounded-full bg-white/10 py-3 font-semibold"><GitFork className="h-5 w-5" /> Remix</button>
          </div>
        </Modal>
      )}

      {/* Fullscreen player */}
      {playing && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black">
          <div className="flex items-center gap-3 px-4 py-2 text-sm">
            <span className="font-semibold">{playing.title}</span><span className="text-white/40">{playing.controls}</span>
            <button onClick={() => remix(playing)} className="ml-auto flex items-center gap-1 rounded-full bg-white/10 px-3 py-1"><GitFork className="h-4 w-4" /> Remix</button>
            <button onClick={() => setPlaying(null)} className="grid h-8 w-8 place-items-center rounded-full bg-white/10"><X className="h-4 w-4" /></button>
          </div>
          <iframe title={playing.title} sandbox="allow-scripts" srcDoc={withHook(playing.html)} className="flex-1" />
        </div>
      )}

      {/* Credits top-up (simulated) */}
      {topUp && (
        <Modal onClose={() => setTopUp(false)}>
          <h3 className="text-2xl font-bold">Get credits</h3>
          <p className="text-sm text-white/50">New game: 10 credits · Edit: 5 credits. One-time payment via Whop, no subscription.</p>
          <div className="mt-4 grid grid-cols-3 gap-3">
            {packs.length === 0 && <p className="col-span-3 text-sm text-white/40">Credit packs are not set up yet.</p>}
            {packs.map((p) => (
              <a key={p.id} href={p.checkoutUrl} target="_blank" rel="noopener noreferrer"
                className="rounded-2xl bg-white/5 p-4 text-center ring-1 ring-white/10 hover:ring-[#4f7cff]">
                <Coins className="mx-auto h-6 w-6 text-yellow-300" />
                <div className="mt-1 text-lg font-bold">{p.credits}</div>
                <div className="text-xs text-white/50">{p.name} · {p.price}</div>
              </a>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <input value={payId} onChange={(e) => setPayId(e.target.value)} placeholder="Paid? Paste your Whop payment ID (pay_…)"
              className="flex-1 rounded-full bg-white/5 px-4 py-2 text-sm outline-none ring-1 ring-white/10 focus:ring-[#4f7cff]" />
            <button onClick={claim} className="rounded-full bg-[#4f7cff] px-4 py-2 text-sm font-semibold">Redeem</button>
          </div>
        </Modal>
      )}

      {feedback && tallyId && (
        <Modal onClose={() => setFeedback(false)}>
          <h3 className="mb-3 text-xl font-bold">Send feedback</h3>
          <iframe title="Feedback" src={`https://tally.so/embed/${tallyId}?hideTitle=1&transparentBackground=1&dynamicHeight=1`} className="h-[480px] w-full rounded-2xl" />
        </Modal>
      )}

      {/* Publish confirmation */}
      {confirmPublish && current && (
        <Modal onClose={() => setConfirmPublish(false)}>
          <h3 className="text-xl font-bold">Publish “{current.title}”?</h3>
          <p className="mt-2 text-sm text-white/60">Everyone on Discover will be able to play and remix it.</p>
          <div className="mt-5 flex justify-end gap-2">
            <button onClick={() => setConfirmPublish(false)} className="rounded-full bg-white/10 px-4 py-2">Cancel</button>
            <button onClick={publish} className="rounded-full bg-[#4f7cff] px-4 py-2 font-semibold">Publish</button>
          </div>
        </Modal>
      )}

      {/* Onboarding */}
      {!onboarded && (
        <Modal onClose={() => { setOnboarded(true); save('dd.onboarded', true); }}>
          <h3 className="text-2xl font-black">Welcome to daydream ☁</h3>
          <ol className="mt-4 space-y-3">
            {[['Pick a reference', 'Start from a style or remix any game.'], ['Describe it', 'Tell daydream what you imagine.'], ['Play & publish', 'Tweak by chatting, then share it.']].map(([t, d], i) => (
              <li key={t} className="flex gap-3 rounded-2xl bg-white/5 p-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#4f7cff] font-bold">{i + 1}</span>
                <div><div className="font-semibold">{t}</div><div className="text-sm text-white/50">{d}</div></div>
              </li>
            ))}
          </ol>
          <button onClick={() => { setOnboarded(true); save('dd.onboarded', true); setView('build'); }}
            className="mt-5 w-full rounded-full bg-[#4f7cff] py-3 font-semibold">Start building</button>
        </Modal>
      )}

      {toast && <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-white px-4 py-2 text-sm font-medium text-black shadow-lg">{toast}</div>}

      {/* Mobile nav */}
      <nav className="fixed bottom-0 left-0 right-0 flex justify-around border-t border-white/5 bg-[#0e0e13] py-2 md:hidden">
        <button onClick={() => setView('discover')} className="flex flex-col items-center text-xs"><Home className="h-5 w-5" />Discover</button>
        <button onClick={() => setView('build')} className="flex flex-col items-center text-xs"><Hammer className="h-5 w-5" />Build</button>
      </nav>
    </div>
  );
}

function NavBtn({ icon: Icon, active, onClick, children }: { icon: any; active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium ${active ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'}`}>
      <Icon className="h-4 w-4" /> {children}
    </button>
  );
}

function Modal({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [onClose]);
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-black/60 p-4 backdrop-blur-md" onClick={onClose}>
      <div className="relative w-full max-w-lg rounded-3xl bg-[#17171d] p-5 ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full bg-white/5"><X className="h-4 w-4" /></button>
        {children}
      </div>
    </div>
  );
}
