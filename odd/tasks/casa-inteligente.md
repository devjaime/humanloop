# Feature: Smart home section (/casa-inteligente)
Objective: bilingual smart-home sales section with a configurable visual simulator, tutorial videos and a product catalog that closes via quote.
Branch: feat/casa-inteligente · Delivery: ask-on-risk · Test runner: none configured (verify with `npm run build` + browser).

## Specs
- S1: "simular de forma visual y muy buena una casa inteligente configurable"
- S2: "seccion de videos enseñando"
- S3: "venta de productos para armar una casa inteligente"
- S4: Sale closes by quote ("Cotización"): the configured home produces an itemized list with total that is sent via WhatsApp/form. No checkout, stock or payment gateway.
- S5: "tiene que ser en ingles y español" — every user-visible string in `src/content/en.ts` and `src/content/es.ts`.
- S6 (assumption): reachable from the landing page (navbar link + teaser), like /simulacion.

## Tasks
- [x] T1 · S3,S5 · inline · catalog data, rooms, presets and bilingual copy · a5eed59
- [x] T2 · S1 · inline · isometric house scene, device toggling, scenes and simulated events · b4554da
- [x] T3 · S4 · inline · quote panel (items, install, total CLP, WhatsApp/copy/email) · b4554da
- [x] T4 · S2,S3 · inline · tutorial videos and product catalog sections · b4554da
- [x] T5 · S6 · inline · landing link + teaser, build and browser verification · b4554da

## Log
- L1 (2026-12-11): "en humanloop lo ocuparemos para tener una seccion de venta de productos de casa inteligente creo que es un buen nicho y podemos empezar con algun proyecto acá, la idea seria simular de forma visual y muy buena una casa inteligente configurable, seccion de videos enseñando y venta de productos para armar una casa inteligente"
- L2 (2026-12-11): user chose "Cotización" for v1 sale closing.
- L3 (2026-12-11): "tiene que ser en ingles y español"
- L4 (2026-12-12): verified `npm run build` OK; browser: intruder event detected with preset "secure"; smoke event missed → "add it" → replay detected; quote total $123.980 = hub 49.990 + smoke 24.990 + install 49.000; EN toggle; mobile 375px no overflow. Fixed SSR hydration mismatch (Math.sin star positions, now rounded). `npm run lint` is not configured in the repo (interactive prompt), skipped.
- L5: Open items — WhatsApp number default set to +56949288019 (user-provided, 2026-12-12), overridable via `NEXT_PUBLIC_QUOTE_WHATSAPP`; optional `NEXT_PUBLIC_QUOTE_EMAIL`; videos show "coming soon" until a `youtubeId` is set in VideoTutorials.tsx; prices are reference values.
