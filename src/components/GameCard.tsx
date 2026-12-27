import { Heart, Play, Wand2 } from 'lucide-react';
import type { GameItem } from '../types';
import { GameCover } from './GameCover';

interface GameCardProps {
  game: GameItem;
  liked: boolean;
  onPlay: (game: GameItem) => void;
  onRemix: (game: GameItem) => void;
  onToggleLike: (id: string) => void;
  showDelete?: boolean;
  onDelete?: (id: string) => void;
}

export function GameCard({
  game,
  liked,
  onPlay,
  onRemix,
  onToggleLike,
  showDelete = false,
  onDelete,
}: GameCardProps) {
  return (
    <article className="group flex flex-col h-full bg-[#09152B] border border-sky-200/14 hover:border-sky-300/40 transition-colors overflow-hidden">
      {/* 16:9 Artwork */}
      <button
        type="button"
        onClick={() => onPlay(game)}
        className="relative aspect-[16/9] w-full overflow-hidden text-left block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        aria-label={`Play ${game.title}`}
      >
        <GameCover game={game} />
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 opacity-95 group-hover:opacity-100 transition-opacity">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-blue-600 text-white shadow-lg">
            <Play className="w-3 h-3 fill-white" />
            Play
          </span>
          <span className="text-[11px] font-mono-tabular text-white/90 bg-[#050B18]/75 px-2 py-1">
            {game.versionLabel}
          </span>
        </div>
      </button>

      {/* Content */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs text-sky-300/85">
            {game.genre}
            {game.mashupSources ? ` · ${game.mashupSources[0]} + ${game.mashupSources[1]}` : ''}
          </div>
          <h3 className="font-display text-lg font-bold tracking-tight text-white leading-snug">
            <button
              type="button"
              onClick={() => onPlay(game)}
              className="text-left hover:text-sky-200 transition-colors"
            >
              {game.title}
            </button>
          </h3>
          <p className="text-sm text-slate-300/90 leading-relaxed line-clamp-2">
            {game.tagline}
          </p>
        </div>

        {/* Bottom metadata & actions */}
        <div className="pt-3 border-t border-sky-200/10 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-400 font-mono-tabular truncate">
            {game.plays.toLocaleString()} plays · {game.author}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleLike(game.id)}
              aria-label={liked ? `Unlike ${game.title}` : `Like ${game.title}`}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs transition-colors border ${
                liked
                  ? 'border-sky-300/45 bg-blue-600/25 text-sky-100'
                  : 'border-sky-200/14 bg-[#0B1833] text-slate-300 hover:text-white'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-sky-300 text-sky-300' : ''}`} />
              <span className="font-mono-tabular">{game.likes + (liked ? 1 : 0)}</span>
            </button>

            <button
              type="button"
              onClick={() => onRemix(game)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-sky-100 bg-[#0D2147] hover:bg-blue-600 border border-sky-200/18 transition-colors whitespace-nowrap"
              title={`Remix ${game.title}`}
            >
              <Wand2 className="w-3 h-3" />
              Remix
            </button>

            {showDelete && onDelete && (
              <button
                type="button"
                onClick={() => onDelete(game.id)}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:text-red-300 border border-sky-200/12 transition-colors whitespace-nowrap"
              >
                Remove
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
