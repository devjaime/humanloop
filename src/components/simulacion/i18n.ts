import type { Who } from "./types";

export type Lang = "es" | "en";

export interface PanelKeys {
  taps: string;
  cursorMoves: string;
  cursorPos: string;
  clicks: string;
  timeHere: string;
  localTime: string;
  timezone: string;
  language: string;
  browser: string;
  os: string;
  cores: string;
  memory: string;
  screen: string;
  viewport: string;
  connection: string;
  colorMode: string;
  battery: string;
}

const es = {
  locale: "es",
  roles: { ada: "lógica", nova: "intuición" } as Record<Who, string>,
  agentLabel: { ada: "ADA, agente lógica", nova: "NOVA, agente intuitiva" } as Record<Who, string>,
  thinks: "· piensa",
  act: "ACTO",
  boot: {
    lines: [
      "> cargando universo_v7.3 ...",
      "> física ............. OK",
      "> tiempo ............. OK",
      "> instanciando agentes: ADA, NOVA",
      "> libre albedrío ..... [SIMULADO]",
      "> observadores externos detectados: 1",
    ],
    kicker: "EXPERIMENTO INTERACTIVO · HUMANLOOP",
    title: "¿Es esto una simulación?",
    lead: "Dos agentes. Un atardecer que se repite. Una sospecha que no los deja en paz.",
    start: "Iniciar simulación",
    hint: "Mejor con sonido · Clic o espacio para avanzar · Nada sale de tu navegador",
  },
  hud: {
    sub: "universo local · agentes: 2",
    observers: " · observadores: 1",
    stability: "ESTABILIDAD",
    auto: "auto",
    manual: "manual",
    skip: "saltar",
    mute: "Silenciar",
    unmute: "Activar sonido",
    pauseAuto: "Pausar avance automático",
    playAuto: "Activar avance automático",
    speed: "Cambiar velocidad",
    skipAria: "Saltar al final",
  },
  progressHint: "clic o espacio para avanzar · toca a los agentes",
  poke: "Tocar a",
  room: {
    label: "PANTALLA DEL OBSERVADOR #1",
    running: "universo_v?.? · ejecutándose en ???",
    caption: "↑ esta es tu pantalla. ¿Y quién mira la tuya?",
  },
  birdTag: "pajaro_01.anim ↺ reutilizado",
  name: {
    label: "Tu nombre se queda en esta pestaña",
    placeholder: "Escribe tu nombre…",
    submit: "Listo",
    skip: "Prefiero no decirlo",
  },
  panel: {
    title: "VARIABLES DEL OBSERVADOR",
    sub: "leídas desde tu navegador · solo en local",
    empty: "escaneando…",
    prefix: "observador",
    dark: "oscuro",
    light: "claro",
    keys: {
      taps: "toques",
      cursorMoves: "cursor.movimientos",
      cursorPos: "cursor.posicion",
      clicks: "clics",
      timeHere: "tiempo_aqui",
      localTime: "hora_local",
      timezone: "zona_horaria",
      language: "idioma",
      browser: "navegador",
      os: "sistema",
      cores: "nucleos_cpu",
      memory: "memoria_aprox",
      screen: "pantalla",
      viewport: "ventana",
      connection: "conexion",
      colorMode: "modo_color",
      battery: "bateria",
    } as PanelKeys,
  },
  ending: {
    kicker: "SIMULACIÓN FINALIZADA",
    title: "Fin del experimento",
    p1Strong: "ADA y NOVA no son conscientes.",
    p1:
      " No se dieron cuenta de nada: son un guion, unas animaciones y unas cuantas líneas de JavaScript. Aun así, por un momento, parecía que te estaban mirando.",
    p2a: (name: string | null) =>
      `Todo lo que “sabían” de ti${name ? `, ${name},` : ""} lo leyeron de tu navegador mientras mirabas, sin pedir ningún permiso. `,
    p2Strong: "Se quedó aquí:",
    p2b: " no guardamos ni enviamos nada a ningún servidor. Al cerrar esta pestaña, desaparece.",
    dataTitle: "Lo que tu navegador nos contó",
    moralA: "Este es un experimento de ",
    moralB: " sobre dos ideas: cuánto revela un navegador sin que lo notes, y lo fácil que es que una máquina ",
    moralEm: "parezca",
    moralC: " darse cuenta. Por eso creemos que, cuando la IA actúa, un humano debe seguir en el loop.",
    restart: "Reiniciar simulación",
    back: "Volver a HumanLoop",
    wink: "psst… seguimos aquí. — N & A",
  },
};

const en: typeof es = {
  locale: "en",
  roles: { ada: "logic", nova: "intuition" },
  agentLabel: { ada: "ADA, the logical agent", nova: "NOVA, the intuitive agent" },
  thinks: "· thinking",
  act: "ACT",
  boot: {
    lines: [
      "> loading universe_v7.3 ...",
      "> physics ............ OK",
      "> time ............... OK",
      "> instantiating agents: ADA, NOVA",
      "> free will .......... [SIMULATED]",
      "> external observers detected: 1",
    ],
    kicker: "INTERACTIVE EXPERIMENT · HUMANLOOP",
    title: "Is this a simulation?",
    lead: "Two agents. A sunset that keeps repeating. A suspicion they can't shake.",
    start: "Start simulation",
    hint: "Best with sound · Click or space to advance · Nothing leaves your browser",
  },
  hud: {
    sub: "local universe · agents: 2",
    observers: " · observers: 1",
    stability: "STABILITY",
    auto: "auto",
    manual: "manual",
    skip: "skip",
    mute: "Mute",
    unmute: "Unmute",
    pauseAuto: "Pause autoplay",
    playAuto: "Resume autoplay",
    speed: "Change speed",
    skipAria: "Skip to the end",
  },
  progressHint: "click or space to advance · poke the agents",
  poke: "Poke",
  room: {
    label: "OBSERVER SCREEN #1",
    running: "universe_v?.? · running on ???",
    caption: "↑ this is your screen. And who's watching yours?",
  },
  birdTag: "bird_01.anim ↺ reused",
  name: {
    label: "Your name stays in this tab",
    placeholder: "Type your name…",
    submit: "Done",
    skip: "I'd rather not say",
  },
  panel: {
    title: "OBSERVER VARIABLES",
    sub: "read from your browser · local only",
    empty: "scanning…",
    prefix: "observer",
    dark: "dark",
    light: "light",
    keys: {
      taps: "taps",
      cursorMoves: "cursor.moves",
      cursorPos: "cursor.position",
      clicks: "clicks",
      timeHere: "time_here",
      localTime: "local_time",
      timezone: "timezone",
      language: "language",
      browser: "browser",
      os: "os",
      cores: "cpu_cores",
      memory: "memory_approx",
      screen: "screen",
      viewport: "window",
      connection: "connection",
      colorMode: "color_mode",
      battery: "battery",
    },
  },
  ending: {
    kicker: "SIMULATION TERMINATED",
    title: "End of the experiment",
    p1Strong: "ADA and NOVA are not conscious.",
    p1:
      " They didn't realize anything: they're a script, some animations and a few lines of JavaScript. Still, for a moment, it looked like they were watching you.",
    p2a: (name: string | null) =>
      `Everything they “knew” about you${name ? `, ${name},` : ""} they read from your browser while you watched, without asking for any permission. `,
    p2Strong: "It stayed here:",
    p2b: " we don't store or send anything to any server. Close this tab and it's gone.",
    dataTitle: "What your browser told us",
    moralA: "This is a ",
    moralB: " experiment about two ideas: how much a browser reveals without you noticing, and how easy it is for a machine to ",
    moralEm: "seem",
    moralC: " aware. That's why we believe that when AI acts, a human should stay in the loop.",
    restart: "Restart simulation",
    back: "Back to HumanLoop",
    wink: "psst… we're still here. — N & A",
  },
};

export const UI: Record<Lang, typeof es> = { es, en };
export type UIStrings = typeof es;
