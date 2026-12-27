import { useEffect, useRef, useState } from 'react';
import {
  Download,
  Heart,
  Maximize2,
  Minimize2,
  RotateCcw,
  Share2,
  Wand2,
  X,
} from 'lucide-react';
import type { GameItem } from '../types';
import { CashCoinToken } from './CashTokens';

interface GamePlayerModalProps {
  game: GameItem;
  liked: boolean;
  canClaimReward: boolean;
  onClose: () => void;
  onToggleLike: (id: string) => void;
  onClaimPlayReward: (game: GameItem) => void;
  onRemix: (game: GameItem) => void;
  onPublish?: (game: GameItem) => void;
}

export function GamePlayerModal({
  game,
  liked,
  canClaimReward,
  onClose,
  onToggleLike,
  onClaimPlayReward,
  onRemix,
  onPublish,
}: GamePlayerModalProps) {
  const [reloadKey, setReloadKey] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  const [rewardedThisView, setRewardedThisView] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (canClaimReward && !rewardedThisView) {
      const timer = window.setTimeout(() => {
        onClaimPlayReward(game);
        setRewardedThisView(true);
      }, 2500);
      return () => window.clearTimeout(timer);
    }
  }, [canClaimReward, game, onClaimPlayReward, rewardedThisView]);

  const handleDownload = () => {
    const blob = new Blob([game.html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${game.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'daydream-game'}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleFullscreen = async () => {
    const el = stageRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
        setIsExpanded(true);
      } else {
        await document.exitFullscreen();
        setIsExpanded(false);
      }
    } catch {
      setIsExpanded((v) => !v);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030712]/88 backdrop-blur-md p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Playing ${game.title}`}
    >
      <div
        ref={stageRef}
        className={`relative flex flex-col w-full bg-[#071124] border border-sky-300/22 shadow-[0_32px_90px_rgba(0,0,0,0.8)] overflow-hidden ${
          isExpanded ? 'h-screen max-w-none' : 'max-w-[1160px] h-[min(90vh,820px)]'
        }`}
      >
        {/* Top stage toolbar */}
        <div className="flex items-center justify-between gap-4 px-4 sm:px-5 py-3 border-b border-sky-200/12 bg-[#08152E]">
          <div className="min-w-0 flex items-center gap-3">
            <h2 className="font-display text-lg font-bold tracking-tight text-white truncate">
              {game.title}
            </h2>
            <span className="hidden sm:inline text-xs text-sky-200/70 whitespace-nowrap">
              {game.genre} · {game.author} · {game.versionLabel}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 hover:text-white border border-sky-200/18 hover:border-sky-300/40 bg-[#0B1C3D] transition-colors whitespace-nowrap"
              title="Restart game"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Restart</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleLike(game.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border transition-colors whitespace-nowrap ${
                liked
                  ? 'bg-blue-600/30 border-sky-300/50 text-sky-100'
                  : 'bg-[#0B1C3D] border-sky-200/18 text-slate-200 hover:text-white'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-sky-300 text-sky-300' : ''}`} />
              <span className="font-mono-tabular">{game.likes + (liked ? 1 : 0)}</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 hover:text-white border border-sky-200/18 bg-[#0B1C3D] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 hover:text-white border border-sky-200/18 bg-[#0B1C3D] transition-colors whitespace-nowrap"
              title="Toggle fullscreen"
            >
              {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center w-9 h-9 text-slate-200 hover:text-white border border-sky-200/18 bg-[#0B1C3D] hover:bg-blue-900/50 transition-colors"
              aria-label="Close game player"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sandboxed live canvas iframe */}
        <div className="relative flex-1 bg-[#040914] min-h-0">
          <iframe
            key={reloadKey}
            title={game.title}
            srcDoc={game.html}
            sandbox="allow-scripts allow-same-origin"
            className="w-full h-full border-0 block"
            allow="autoplay"
          />
        </div>

        {/* Bottom metadata & actions rail */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-t border-sky-200/12 bg-[#08152E]">
          <div className="min-w-0 space-y-0.5">
            <div className="text-xs font-medium text-sky-100 truncate">
              Controls: <span className="text-sky-200/80 font-normal">{game.controls}</span>
            </div>
            <div className="text-xs text-slate-400 truncate">{game.howToPlay}</div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {canClaimReward && !rewardedThisView && (
              <div className="inline-flex items-center gap-2 pr-2 text-xs text-sky-200 font-mono-tabular whitespace-nowrap">
                <CashCoinToken value={game.playReward >= 10 ? 10 : 5} size="xs" />
                +{game.playReward} Cash playing
              </div>
            )}

            {game.isUserCreated && !game.isPublished && onPublish && (
              <button
                type="button"
                onClick={() => onPublish(game)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 transition-colors whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5" />
                Publish (+20 Cash)
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onRemix(game);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors whitespace-nowrap"
            >
              <Wand2 className="w-3.5 h-3.5" />
              Remix Game
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
