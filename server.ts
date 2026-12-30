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
        'Complete HTML5 document (<!DOCTYPE html>...) implementing the full playable game. May load ONLY Phaser 3 from https://cdn.jsdelivr.net/npm/phaser@3.80.1/dist/phaser.min.js or Three.js from https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js. No other external URLs.',
    },
  },
  required: ['title', 'tagline', 'genre', 'controls', 'howToPlay', 'paletteAccent', 'html'],
};

const GAME_SYSTEM_INSTRUCTION = `You are the lead game developer at Daydream, an AI game studio. Turn the user's prompt (or remix request) into a REAL, complete, original browser game, not a prototype.

Engine:
- 2D games: use Phaser 3 via <script src="https://cdn.jsdelivr.net/npm/phaser@3.80.1/dist/phaser.min.js"></script>, with Arcade Physics, multiple Scenes, tweens, particles, and camera shake/flash.
- 3D games: use Three.js via <script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js"}}</script> and a module script, with lights, fog, shadows, and a follow camera.
- No other external URLs. Generate all art procedurally (Phaser Graphics -> generateTexture, or Three meshes/materials) and all sound with the Web Audio API (SFX + a simple looping chiptune music track).

Required game structure (every game):
1. Boot/Title scene: animated background, game title, Play, How to Play, and Settings (music volume, SFX volume, mute).
2. At least 3 distinct levels or escalating waves with a clear goal each, a level-complete screen, and a final win screen.
3. HUD: score, best (localStorage in try/catch), lives/health, level, and a pause button. P or Esc pauses, with a Resume / Restart / Quit to Title menu.
4. Game feel: hit-stop, screen shake, particles, squash-and-stretch, coyote time and jump buffering for platformers, enemy variety with simple AI, power-ups, and a boss or final challenge.
5. Game Over screen with score, best and Retry (also R / Enter).
6. Controls: keyboard (WASD/arrows/Space) AND on-screen touch controls on mobile. Full-viewport, responsive (Phaser Scale.FIT, or a Three resize handler).
7. Robust code: clamp delta time, no alert/confirm/prompt, no console errors, and wrap everything in try/catch, posting errors via parent.postMessage({type:'daydream-error', message}, '*').
8. Original names and art only. Never copy existing games' names, characters, or assets.
When given existing source to remix, keep everything that works and apply the requested change surgically. Output strictly valid JSON matching the schema.`;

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

      if (!parsed || typeof parsed.html !== 'string' || !/<script/i.test(parsed.html)) {
        res.status(502).json({ error: 'Generated output did not contain a playable game. Please retry.' });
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

  // ---- Credits via Whop one-time payments ----
  // Set in env: WHOP_API_KEY, and plan IDs WHOP_PLAN_STARTER / WHOP_PLAN_CREATOR / WHOP_PLAN_STUDIO (one-time plans).
  const CREDIT_PACKS = [
    { id: 'starter', name: 'Starter', credits: 100, price: '$5', planId: process.env.WHOP_PLAN_STARTER },
    { id: 'creator', name: 'Creator', credits: 300, price: '$12', planId: process.env.WHOP_PLAN_CREATOR },
    { id: 'studio', name: 'Studio', credits: 1000, price: '$35', planId: process.env.WHOP_PLAN_STUDIO },
  ];
  const claimedPayments = new Set<string>(); // NOTE: in-memory; use a database in production.

  app.get('/api/credits/packs', (_req, res) => {
    res.json({
      packs: CREDIT_PACKS.filter((p) => p.planId).map((p) => ({
        id: p.id, name: p.name, credits: p.credits, price: p.price,
        checkoutUrl: `https://whop.com/checkout/${p.planId}`,
      })),
      tallyFormId: process.env.TALLY_FORM_ID || null,
    });
  });

  app.post('/api/credits/claim', async (req, res) => {
    try {
      const paymentId = String(req.body?.paymentId || '').trim();
      if (!/^pay_[A-Za-z0-9]+$/.test(paymentId)) {
        res.status(400).json({ error: 'Enter a valid Whop payment ID (starts with pay_).' });
        return;
      }
      if (!process.env.WHOP_API_KEY) {
        res.status(503).json({ error: 'Payments are not configured yet (WHOP_API_KEY missing).' });
        return;
      }
      if (claimedPayments.has(paymentId)) {
        res.status(409).json({ error: 'This payment was already redeemed.' });
        return;
      }
      const r = await fetch(`https://api.whop.com/api/v1/payments/${paymentId}`, {
        headers: { Authorization: `Bearer ${process.env.WHOP_API_KEY}` },
      });
      if (!r.ok) {
        res.status(404).json({ error: 'Payment not found.' });
        return;
      }
      const pay: any = await r.json();
      if (pay.status !== 'paid' && !pay.paid_at) {
        res.status(402).json({ error: 'Payment has not completed yet.' });
        return;
      }
      const planIds: string[] = [pay.plan_id, ...(pay.line_items ?? []).map((li: any) => li.variant_id)].filter(Boolean);
      const pack = CREDIT_PACKS.find((p) => p.planId && planIds.includes(p.planId));
      if (!pack) {
        res.status(400).json({ error: 'This payment is not a Daydream credit pack.' });
        return;
      }
      claimedPayments.add(paymentId);
      res.json({ credits: pack.credits, pack: pack.name });
    } catch (err: any) {
      console.error('[Daydream API] Credit claim failed:', err?.message);
      res.status(500).json({ error: 'Could not verify payment. Try again.' });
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
