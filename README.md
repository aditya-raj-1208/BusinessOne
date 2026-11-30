# BusinessOne — Voice-First Munimji PWA

Voice-first Progressive Web App for Indian shopkeepers (hardware, kirana, electricals) built with React 18, TypeScript, Tailwind CSS, Vite, Supabase, Sarvam AI, and Google Gemini 2.0 Flash.

## Quick Start (Demo Mode — Zero API Keys Needed)

### With Docker
```bash
docker-compose up --build
```
Open `http://localhost:3000`.

### Local Development
```bash
pnpm install
pnpm dev
```

## Optional API Keys (`.env`)
Copy `.env.example` to `.env` to enable live Supabase persistence, Sarvam STT/TTS, and Gemini 2.0 Flash NLU. Without `.env`, Demo Mode activates automatically with 20 products, 5 customers, 3 suppliers, and 5 voice/text demo scenarios.

## Features
- **Voice & Text Munimji Assistant:** Hindi/Hinglish billing, stock checks, price checks, reservations, daily summary, reorder suggestions, missed demand, and mid-draft corrections.
- **Integer Paise Currency:** All money stored and computed in integer paise (`₹1 = 100 paise`).
- **Offline Queue:** IndexedDB (`idb`) queues actions if Supabase is unreachable.
- **WhatsApp Bill:** Formatted bill generation with `wa.me` deep link.
- **Role-Based Access:** Staff role hides `cost_price_paise`.
