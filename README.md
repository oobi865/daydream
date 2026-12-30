# Daydream

Build, play and remix AI-made browser games. Describe a game, and Daydream generates a full Phaser (2D) or Three.js (3D) game with menus, levels, sound and touch controls. Broken games are auto-fixed.

## Run locally

```bash
bun install
cp .env.example .env   # then fill in the values below
bun run dev            # http://localhost:3000
```

## Environment variables

| Variable | What it's for |
| --- | --- |
| `GEMINI_API_KEY` | Generates the games (Google AI Studio key) |
| `WHOP_API_KEY` | Verifies credit purchases (Whop dashboard → Developer) |
| `WHOP_PLAN_STARTER` | Whop plan ID for 100 credits ($5, one-time) |
| `WHOP_PLAN_CREATOR` | Whop plan ID for 300 credits ($12, one-time) |
| `WHOP_PLAN_STUDIO` | Whop plan ID for 1,000 credits ($35, one-time) |
| `TALLY_FORM_ID` | Tally form shown behind the Feedback button |

## Credits

- New game: 10 credits. Edit: 5 credits. Auto-fixes are free.
- Buyers pay on Whop, then paste their payment ID (`pay_…`) into **Get credits → Redeem**. Set the Whop redirect to `https://YOUR_DOMAIN/?payment_id={PAYMENT_ID}` to fill it in automatically.

## Known limits

- Credits and games are stored in the browser (localStorage).
- Redeemed payment IDs are kept in server memory; add a database before launch.
