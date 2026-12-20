# Feature: Virtual electronics lab for the smart home (/casa-inteligente)
Objective: a modern Electronics-Workbench-style simulator where visitors wire realistic smart-home components and see how they work.
Branch: feat/laboratorio-virtual · Delivery: single-pr (same as #16), work-unit commits · Test runner: `node --test src/components/lab/engine/` (Node 22, no new dependency), plus `npx tsc --noEmit`, `npm run build`, browser.

## Specs
- S1: "un simulador con movimiento mas realista"
- S2: "con piezas más cercanas a la realidad de componentes"
- S3: "para armar y probar de casa inteligente para ver como funcionan en este simulador más moderno y mas avanzando" (reference: https://electronicworkbenchewb.com/)
- S4: "eso que quede en esta pagina" — assumption: embedded as a section of /casa-inteligente, with a full-screen mode.
- S5 (from feature casa-inteligente): "tiene que ser en ingles y español" — matching keys in both dictionaries.
- S6 (assumption): the circuit is really solved (nodal analysis, 220 V 50 Hz AC and DC), so wrong wiring has real consequences: burnt LEDs, tripped breaker.

## Tasks
- [x] T1 · S3,S6 · inline · simulation engine, device models and tests · 799e4bf, d3ee7e8
- [x] T2 · S1,S2 · inline · realistic component artwork driven by device state · 68bf080
- [x] T3 · S1,S3 · inline · workbench: drag, wire, pan/zoom, instruments, inspector, undo, persistence · 9d495ca
- [x] T4 · S3,S5 · inline · guided projects and bilingual copy · 9d495ca
- [x] T5 · S4 · inline · integration in /casa-inteligente, build and browser verification · 0cc6c3c

## Log
- L1 (2026-12-20): "cuando estudiaba electronica existia un proyecto https://electronicworkbenchewb.com/ quisiera un simulador con movimiento mas realista con piezas más cercanas a la realidad de componentes para armar y probar de casa inteligente para ver como funcionan en este simulador más moderno y mas avanzando y eso que quede en esta pagina"
- L2 (2026-12-20): route inline for every task: engine, artwork and bench share one contract (terminals + view state), no independent units. 2D SVG chosen over 3D: precise wiring, no new dependency.
- L3 (2026-12-20): verified: 23 engine tests, `tsc` clean for the lab, `npm run build` OK. Browser on the production build: all 7 guided projects, wiring by drag and by click, LED burning, breaker trip, undo, rule editing, persistence, EN/ES, 390 px mobile; 73 fps. Fixed along the way: undo after selecting a part, false brownout warning on switch-off, pre-existing 8 px horizontal overflow of the configurator grid on mobile.
- L4: Not verified on a physical phone (pinch zoom and touch wiring only emulated or untested). Models are simplified: no protective earth, RCD, capacitors or inductive spikes.
