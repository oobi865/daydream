import { useState } from 'react';
import { ArrowRight, Shuffle, Wand2 } from 'lucide-react';
import type { GameItem } from '../types';
import { GameCover } from './GameCover';
import { CREATE_GAME_COST } from '../lib/cash';

interface MashupLabProps {
  games: GameItem[];
  onBuildMashup: (prompt: string, titleHint: string) => void;
}

export function MashupLab({ games, onBuildMashup }: MashupLabProps) {
  const [firstId, setFirstId] = useState<string>(games[0]?.id || 'cloud-drift');
  const [secondId, setSecondId] = useState<string>(games[1]?.id || 'aether-blade');
  const [twist, setTwist] = useState('');

  const gameA = games.find((g) => g.id === firstId) || games[0];
  const gameB = games.find((g) => g.id === secondId) || games[1] || games[0];

  const randomize = () => {
    if (games.length < 2) return;
    const i = Math.floor(Math.random() * games.length);
    let j = Math.floor(Math.random() * games.length);
    if (j === i) j = (i + 1) % games.length;
    setFirstId(games[i].id);
    setSecondId(games[j].id);
  };

  const handleFuse = () => {
    if (!gameA || !gameB) return;
    const basePrompt = `Create a playable mashup game fusing "${gameA.title}" (${gameA.tagline}) with "${gameB.title}" (${gameB.tagline}). Blend their core mechanics cleanly into one cohesive cobalt-blue HTML5 Canvas game with glowing Cash coin pickups, crisp visual feedback, and escalating waves or speed.`;
    const fullPrompt = twist.trim()
      ? `${basePrompt} Extra twist: ${twist.trim()}`
      : basePrompt;
    onBuildMashup(fullPrompt, `${gameA.title} × ${gameB.title}`);
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-sky-200/12 pb-6">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs font-medium text-sky-300">
            Daydream Mashup Lab
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
            Fuse any two games into one.
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Pick two worlds from the catalog and Daydream will write a crossover prompt combining
            both rule sets, art styles, and controls into a brand-new playable game.
          </p>
        </div>

        <button
          type="button"
          onClick={randomize}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-sky-100 border border-sky-200/22 bg-[#0B1730] hover:bg-[#102348] transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <Shuffle className="w-4 h-4" />
          Shuffle Pair
        </button>
      </div>

      {/* Fusion Selector Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-6 items-stretch">
        {/* Game A */}
        <div className="bg-[#09152B] border border-sky-200/15 flex flex-col overflow-hidden">
          <div className="aspect-[16/9] w-full overflow-hidden">
            {gameA && <GameCover game={gameA} />}
          </div>
          <div className="p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="mashup-a"
                className="text-xs font-medium text-sky-300 block"
              >
                First World
              </label>
              <select
                id="mashup-a"
                value={firstId}
                onChange={(e) => setFirstId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm text-white bg-[#060E20] border border-sky-200/20 focus:border-sky-400 focus:outline-none"
              >
                {games.map((g) => (
                  <option key={g.id} value={g.id} className="bg-[#060E20]">
                    {g.title} — {g.genre}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">{gameA?.tagline}</p>
          </div>
        </div>

        {/* Connector */}
        <div className="flex items-center justify-center py-2">
          <div className="w-12 h-12 rounded-full border border-sky-300/35 bg-blue-600/20 flex items-center justify-center text-sky-200 font-display text-2xl font-bold">
            +
          </div>
        </div>

        {/* Game B */}
        <div className="bg-[#09152B] border border-sky-200/15 flex flex-col overflow-hidden">
          <div className="aspect-[16/9] w-full overflow-hidden">
            {gameB && <GameCover game={gameB} />}
          </div>
          <div className="p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="mashup-b"
                className="text-xs font-medium text-sky-300 block"
              >
                Second World
              </label>
              <select
                id="mashup-b"
                value={secondId}
                onChange={(e) => setSecondId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm text-white bg-[#060E20] border border-sky-200/20 focus:border-sky-400 focus:outline-none"
              >
                {games.map((g) => (
                  <option key={g.id} value={g.id} className="bg-[#060E20]">
                    {g.title} — {g.genre}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">{gameB?.tagline}</p>
          </div>
        </div>
      </div>

      {/* Twist & Build CTA */}
      <div className="p-6 bg-[#09152B] border border-sky-200/16 space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="mashup-twist" className="text-xs font-medium text-sky-200 block">
            Optional Twist
          </label>
          <input
            id="mashup-twist"
            type="text"
            value={twist}
            onChange={(e) => setTwist(e.target.value)}
            placeholder="Example: Add double-jump gravity flips and bonus blue banknote pickups every 30 seconds"
            className="w-full px-4 py-3 text-sm text-white placeholder:text-slate-500 bg-[#050C1B] border border-sky-200/20 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="text-xs text-slate-400">
            Fuses <span className="text-slate-200 font-medium">{gameA?.title}</span> +{' '}
            <span className="text-slate-200 font-medium">{gameB?.title}</span> · Generation
            costs <span className="text-sky-300 font-mono-tabular">{CREATE_GAME_COST} Cash</span>
          </div>
          <button
            type="button"
            onClick={handleFuse}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors whitespace-nowrap"
          >
            <Wand2 className="w-4 h-4" />
            Fuse in Studio
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
