import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const GAME_GENERATION_SCHEMA = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Short memorable 2 to 4 word game title.',
    },
    tagline: {
      type: 'string',
      description: 'Crisp one-sentence hook describing the game objective.',
    },
    genre: {
      type: 'string',
      enum: ['Arcade', 'Mashups', 'Action', 'Puzzle', 'Strategy'],
      description: 'Primary game category.',
    },
    controls: {
      type: 'string',
      description: 'Concise control summary, e.g. Arrow keys or WASD to move, Space to jump.',
    },
    howToPlay: {
      type: 'string',
      description: 'Two short sentences explaining how to score and win or survive.',
    },
    paletteAccent: {
      type: 'string',
      description: 'Hex color accent matching the blue-forward Daydream aesthetic.',
    },
    html: {
      type: 'string',
      description:
        'Complete self-contained HTML5 document (<!DOCTYPE html>...) implementing the full playable game with inline CSS and JS on a full-viewport canvas. No external CDN scripts, fonts, or images.',
    },
  },
  required: ['title', 'tagline', 'genre', 'controls', 'howToPlay', 'paletteAccent', 'html'],
};

const GAME_SYSTEM_INSTRUCTION = `You are the lead game engineer for Daydream by Dreams, a designer-crafted blue game creation studio.
Your job is to turn a single user prompt (or mashup/remix request) into a genuinely fun, responsive, visually stunning, 100% self-contained HTML5 Canvas game.

Hard technical requirements for the returned "html" field:
1. Return a complete HTML5 document starting with <!DOCTYPE html>.
2. Use ZERO external dependencies: no external scripts, no CDN URLs, no external images, no external fonts. Use crisp system sans/monospace fonts and procedural canvas rendering.
3. Fill the entire viewport (html, body { margin:0; padding:0; width:100%; height:100%; overflow:hidden; background:#050b18; }) and scale the canvas cleanly using devicePixelRatio on resize.
4. Art direction: lean into Daydream's refined midnight-blue, cobalt, glacial silver, ice-white, and sapphire aesthetic (unless the user explicitly asks for another color theme). Use layered parallax depth, subtle glow/bloom via canvas shadowBlur or radial gradients, crisp geometric silhouettes, particle bursts, screen shake on impacts, and smooth easing animations.
5. Gameplay quality:
   - Immediate Start Screen drawn over a live animated background canvas with a crisp title, brief control hint, and a clickable Start button (also starts on Space / Enter).
   - Tight, fair game feel: delta-time clamped (Math.min(dt, 0.05)), smooth acceleration/friction, clear hitboxes, escalating difficulty, combos/multipliers, and collectible glowing blue Cash coins that increase score.
   - Support BOTH keyboard (Arrow keys / WASD / Space) AND mouse/touch controls so anyone can play immediately in desktop or mobile viewports.
   - Optional Web Audio synthesizer sound effects unlocked on first user click/key with a mute toggle button inside the HUD.
   - Clean, minimal HUD in the top corners (Score, Best saved in try/catch localStorage, Lives/Wave/Timer if relevant, Pause/Mute).
   - Game Over screen with final score, best score, coins collected, and instant Play Again button (also Space / Enter / R to restart).
6. Never use alert(), confirm(), or prompt(). Wrap any localStorage calls in try/catch.
7. Output strictly valid JSON matching the requested schema. Make the game completely bug-free, readable, and deeply enjoyable on the first click.`;

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasApiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/games/generate', async (req, res) => {
    try {
      const { prompt, style, mode, genreHint, remixOf, remixHtml } = req.body ?? {};

      if (typeof prompt !== 'string' || prompt.trim().length < 4) {
        res.status(400).json({ error: 'Please describe the game you want to build (at least 4 characters).' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error:
            'Gemini API key is not configured yet on the server. Add GEMINI_API_KEY in Settings > Secrets to generate new games.',
        });
        return;
      }

      const trimmedPrompt = prompt.trim().slice(0, 1200);
      const userParts = [
        `Build a complete, highly polished, playable HTML5 Canvas game from this prompt:\n"${trimmedPrompt}"`,
      ];

      if (style && typeof style === 'string') {
        userParts.push(`Visual Style: ${style.slice(0, 120)}`);
      }
      if (mode && typeof mode === 'string') {
        userParts.push(`Play Mode: ${mode.slice(0, 80)}`);
      }
      if (genreHint && typeof genreHint === 'string' && genreHint !== 'Auto') {
        userParts.push(`Preferred Genre: ${genreHint.slice(0, 60)}`);
      }
      if (remixOf && typeof remixOf === 'string') {
        userParts.push(`This is a Daydream remix inspired by: "${remixOf.slice(0, 120)}".`);
      }
      if (remixHtml && typeof remixHtml === 'string' && remixHtml.length < 180000) {
        userParts.push(
          `Existing game source to evolve/remix (keep what works well and apply the requested changes):\n\`\`\`html\n${remixHtml.slice(0, 90000)}\n\`\`\``
        );
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: userParts.join('\n\n'),
        system_instruction: GAME_SYSTEM_INSTRUCTION,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: GAME_GENERATION_SCHEMA,
        },
        generation_config: {
          thinking_level: 'medium',
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'The game generator returned an empty response. Please try again.' });
        return;
      }

      let parsed: any;
      try {
        parsed = JSON.parse(raw);
      } catch {
        // Attempt to extract JSON object if wrapped in fences
        const start = raw.indexOf('{');
        const end = raw.lastIndexOf('}');
        if (start >= 0 && end > start) {
          parsed = JSON.parse(raw.slice(start, end + 1));
        } else {
          throw new Error('Could not parse generated game payload.');
        }
      }

      if (!parsed || typeof parsed.html !== 'string' || !parsed.html.toLowerCase().includes('<canvas')) {
        res.status(502).json({ error: 'Generated output did not contain a valid playable canvas game. Please retry.' });
        return;
      }

      res.json({
        title: String(parsed.title || 'Untitled Dream').slice(0, 60),
        tagline: String(parsed.tagline || 'A custom game forged inside Daydream.').slice(0, 180),
        genre: ['Arcade', 'Mashups', 'Action', 'Puzzle', 'Strategy'].includes(parsed.genre)
          ? parsed.genre
          : 'Arcade',
        controls: String(parsed.controls || 'Arrow keys / WASD / Mouse & Space').slice(0, 140),
        howToPlay: String(parsed.howToPlay || 'Score points, collect blue Cash coins, and survive as long as you can.').slice(0, 260),
        paletteAccent: /^#[0-9a-fA-F]{6}$/.test(String(parsed.paletteAccent || ''))
          ? String(parsed.paletteAccent)
          : '#3B82F6',
        html: parsed.html,
      });
    } catch (err: any) {
      const status = typeof err?.status === 'number' ? err.status : 500;
      const msg = String(err?.message || 'Unexpected error generating game.');
      console.error('[Daydream API] Game generation failed:', msg);

      if (status === 403 || msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          error: 'API key error. Please verify GEMINI_API_KEY in Settings > Secrets and try again.',
        });
        return;
      }
      if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'Rate limit or quota reached. Wait a moment or check your API key quota in Settings > Secrets.',
        });
        return;
      }
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: `Could not generate game: ${msg.slice(0, 220)}`,
      });
    }
  });

  app.post('/api/games/search-web', async (req, res) => {
    try {
      const { query, popular } = req.body ?? {};
      const cleanQuery = typeof query === 'string' ? query.trim().slice(0, 200) : '';

      if (!popular && cleanQuery.length < 2) {
        res.status(400).json({ error: 'Enter a game name or topic to search on Google.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error:
            'Gemini API key is not configured yet on the server. Add GEMINI_API_KEY in Settings > Secrets to search live Google results.',
        });
        return;
      }

      const searchPrompt = popular
        ? 'Search Google for the most popular and trending video games right now across PC, console, mobile, and browser. Return 6 to 8 games.'
        : `Search Google for video games matching "${cleanQuery}". Return 6 to 8 relevant real games (include exact matches first, plus similar popular games if fewer than 6 match).`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `${searchPrompt}

Respond ONLY with valid JSON (no markdown fences, no commentary) in this exact shape:
{
  "summary": "1-2 concise sentences summarizing what you found.",
  "results": [
    {
      "title": "Exact game title",
      "genre": "Genre name",
      "platforms": "PC · Console · Mobile · Browser (pick actual ones)",
      "developer": "Studio or publisher",
      "year": "Release year",
      "description": "Concise 1-2 sentence overview of gameplay and why players like it.",
      "remixPrompt": "A short original Daydream HTML5 Canvas game prompt inspired by its core mechanic (do not use copyrighted names in the prompt)."
    }
  ]
}`,
        tools: [{ type: 'google_search' }],
        store: false,
      });

      const rawText = interaction.output_text?.trim() || '';

      // Extract grounded Google Search source citations
      const sourcesMap = new Map<string, { url: string; title: string }>();
      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (ann.type === 'url_citation' && ann.url && !sourcesMap.has(ann.url)) {
                  let fallbackTitle = ann.url;
                  try {
                    fallbackTitle = new URL(ann.url).hostname.replace(/^www\./, '');
                  } catch {
                    // keep raw url
                  }
                  sourcesMap.set(ann.url, {
                    url: ann.url,
                    title: ann.title || fallbackTitle,
                  });
                }
              }
            }
          }
        }
      }
      const sources = Array.from(sourcesMap.values()).slice(0, 12);

      let summary = '';
      let results: Array<{
        title: string;
        genre: string;
        platforms: string;
        developer: string;
        year: string;
        description: string;
        remixPrompt: string;
      }> = [];

      const jsonMatchStart = rawText.indexOf('{');
      const jsonMatchEnd = rawText.lastIndexOf('}');
      if (jsonMatchStart >= 0 && jsonMatchEnd > jsonMatchStart) {
        try {
          const parsed = JSON.parse(rawText.slice(jsonMatchStart, jsonMatchEnd + 1));
          summary = typeof parsed.summary === 'string' ? parsed.summary.slice(0, 360) : '';
          if (Array.isArray(parsed.results)) {
            results = parsed.results
              .filter((r: any) => r && typeof r.title === 'string')
              .slice(0, 10)
              .map((r: any) => ({
                title: String(r.title).slice(0, 80),
                genre: String(r.genre || 'Game').slice(0, 40),
                platforms: String(r.platforms || 'Multi-platform').slice(0, 80),
                developer: String(r.developer || 'Various').slice(0, 60),
                year: String(r.year || '').slice(0, 16),
                description: String(r.description || '').slice(0, 320),
                remixPrompt: String(
                  r.remixPrompt ||
                    `Create a sleek cobalt-blue arcade game capturing the pacing and fun loop of a ${String(r.genre || 'action')} game.`
                ).slice(0, 260),
              }));
          }
        } catch {
          summary = rawText.slice(0, 600);
        }
      } else {
        summary = rawText.slice(0, 600);
      }

      res.json({
        query: popular ? 'Popular games right now' : cleanQuery,
        summary,
        results,
        sources,
      });
    } catch (err: any) {
      const status = typeof err?.status === 'number' ? err.status : 500;
      const msg = String(err?.message || 'Unexpected error searching Google.');
      console.error('[Daydream API] Google game search failed:', msg);

      if (status === 403 || msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          error: 'API key error. Please verify GEMINI_API_KEY in Settings > Secrets and try again.',
        });
        return;
      }
      if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'Search rate limit reached. Wait a moment or check your quota in Settings > Secrets.',
        });
        return;
      }
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: `Could not search Google: ${msg.slice(0, 220)}`,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Daydream by Dreams server listening on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start Daydream server:', err);
  process.exit(1);
});
