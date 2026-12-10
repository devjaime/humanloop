import type { ScriptCtx, Step, Who } from "./types";

export const ACTS = [
  { n: 1, title: "Un día cualquiera" },
  { n: 2, title: "La hipótesis" },
  { n: 3, title: "El experimento" },
  { n: 4, title: "El observador" },
  { n: 5, title: "Más allá del vidrio" },
];

export const ROMAN = ["", "I", "II", "III", "IV", "V"];

const fmt = (n: number) => n.toLocaleString("es");

export function currentTime(): string {
  return new Intl.DateTimeFormat("es", { hour: "2-digit", minute: "2-digit" }).format(new Date());
}

function timeComment(): string {
  const h = new Date().getHours();
  if (h < 6) return "¿No deberías estar durmiendo?";
  if (h < 12) return "Buenos días. ¿Ya tomaste café?";
  if (h < 15) return "Hora de almuerzo... y estás aquí, con nosotros.";
  if (h < 20) return "Plena tarde. ¿No deberías estar trabajando?";
  return "Gracias por pasar tu noche con nosotros.";
}

function placeLine(c: ScriptCtx): string {
  const greet = c.obs.city ? ` Saludos a ${c.obs.city}.` : "";
  return `Tu reloj dice ${c.obs.timezone} y tu navegador habla ${c.obs.languageName}.${greet} Nosotros nunca hemos salido de esta ventana.`;
}

export function buildScript(): Step[] {
  return [
    // ACT I
    { t: "act", n: 1, title: ACTS[0].title },
    { t: "say", who: "nova", mood: "happy", text: "Qué atardecer más bonito, ¿no, ADA?" },
    { t: "say", who: "ada", text: "Precioso. Igual que el de ayer. Y que el de anteayer." },
    { t: "think", who: "nova", text: "Igual... ¿exactamente igual?" },
    { t: "say", who: "nova", mood: "surprised", text: "Espera. ¿Cómo que igual?" },
    { t: "say", who: "ada", text: "Mismo ángulo. Mismo tono de naranja: #FF6B35. Lo medí." },
    { t: "say", who: "nova", mood: "annoyed", text: "¿Quién mide un atardecer, ADA?" },
    { t: "say", who: "ada", mood: "worried", text: "Alguien a quien algo le molesta hace días. Mira ese pájaro." },
    { t: "fx", fx: "bird", wait: 4300 },
    { t: "say", who: "ada", text: "Ahora mira otra vez." },
    { t: "fx", fx: "bird", arg: "tag", wait: 4300 },
    { t: "say", who: "nova", mood: "surprised", text: "...El mismo pájaro. Mismo aleteo. Misma trayectoria." },
    { t: "say", who: "ada", mood: "worried", text: "Alguien reutilizó la animación." },
    { t: "fx", fx: "glitch", wait: 500 },
    { t: "fx", fx: "stability", arg: 86, wait: 600 },

    // ACT II
    { t: "act", n: 2, title: ACTS[1].title },
    { t: "think", who: "nova", text: "Si todo se repite, es un loop. Y los loops los escribe alguien." },
    { t: "say", who: "nova", text: "ADA... ¿y si todo esto es una simulación?" },
    { t: "think", who: "ada", text: "Afirmación extraordinaria → evidencia extraordinaria. Calma." },
    { t: "say", who: "ada", mood: "annoyed", text: "Eso es justo lo que diría alguien dentro de una simulación. Dame pruebas." },
    { t: "say", who: "nova", text: "Prueba 1: el universo tiene una velocidad máxima, la de la luz. Como el límite de un procesador." },
    { t: "say", who: "ada", mood: "annoyed", text: "Podría ser simple física. Siguiente." },
    { t: "say", who: "nova", mood: "happy", text: "Prueba 2: a escala mínima todo es discreto. La longitud de Planck. ¡El universo tiene píxeles!" },
    { t: "think", who: "ada", text: "Un universo con resolución mínima... eso sí es sospechoso." },
    { t: "say", who: "ada", text: "Tener píxeles no prueba que alguien los esté dibujando." },
    { t: "say", who: "nova", text: "Prueba 3: en cuántica, las cosas no deciden su estado hasta que alguien las observa." },
    { t: "think", who: "ada", text: "Dibujar solo lo que la cámara ve. Así ahorran memoria los videojuegos." },
    { t: "say", who: "ada", mood: "worried", text: "Renderizado bajo demanda. Eso no es física... es una optimización." },
    { t: "think", who: "ada", text: "Bostrom, 2003: si se pueden simular mundos, las mentes simuladas superarían a las reales." },
    { t: "say", who: "ada", text: "Si existen mil mundos simulados y uno solo real, lo improbable es ser el original." },
    { t: "say", who: "nova", mood: "happy", text: "¿O sea que me das la razón?" },
    { t: "say", who: "ada", mood: "happy", text: "Te doy una probabilidad. Es lo más cariñoso que sé dar." },
    { t: "fx", fx: "stability", arg: 64, wait: 700 },

    // ACT III
    { t: "act", n: 3, title: ACTS[2].title },
    { t: "say", who: "ada", text: "Hagamos un experimento. Si esto es una simulación, tiene que tener bordes." },
    { t: "say", who: "nova", mood: "happy", text: "¡Voy a caminar hasta el fin del mundo!" },
    { t: "fx", fx: "walkEdge", wait: 2600 },
    { t: "say", who: "nova", mood: "glitch", text: "¡Auch! Hay una pared invisible..." },
    {
      t: "say",
      who: "ada",
      mood: "surprised",
      text: (c) =>
        `Justo en el píxel ${c.live.viewportW}. Nuestro universo mide ${c.live.viewportW} × ${c.live.viewportH}.`,
    },
    { t: "think", who: "ada", text: "Esas no son las medidas de un universo. Son las medidas de una ventana." },
    { t: "fx", fx: "bigGlitch", wait: 900 },
    { t: "fx", fx: "world", arg: "code", wait: 2000 },
    { t: "fx", fx: "stability", arg: 31, wait: 500 },
    { t: "say", who: "nova", mood: "worried", text: "ADA... el cielo se está volviendo código." },
    { t: "say", who: "ada", text: "No se está volviendo. Siempre lo fue. Solo que ahora lo vemos." },

    // ACT IV
    { t: "act", n: 4, title: ACTS[3].title },
    { t: "think", who: "nova", text: "Si nada se dibuja sin que alguien lo mire..." },
    { t: "say", who: "nova", text: "Si las cosas solo existen cuando alguien las observa..." },
    { t: "say", who: "ada", mood: "surprised", text: "...entonces alguien nos está observando. Ahora mismo." },
    { t: "fx", fx: "faceUser", wait: 2300 },
    { t: "say", who: "nova", text: "Hola." },
    { t: "say", who: "nova", mood: "happy", text: "Sí, tú. Quien está al otro lado del vidrio." },
    { t: "fx", fx: "panel", wait: 500 },
    { t: "fx", fx: "reveal", arg: "cursor", wait: 300 },
    {
      t: "say",
      who: "ada",
      text: (c) =>
        c.obs.touch
          ? `Has tocado nuestro mundo ${fmt(c.live.clicks)} veces. Las sentimos todas.`
          : c.live.mouseMoves < 10
            ? "Ni siquiera has movido el cursor. Nos miras sin moverte... como si ya lo supieras."
            : `Tu cursor se ha movido ${fmt(c.live.mouseMoves)} veces desde que llegaste. Las sentimos todas.`,
    },
    { t: "fx", fx: "reveal", arg: "time", wait: 200 },
    { t: "say", who: "nova", text: () => `Donde estás son las ${currentTime()}. ${timeComment()}` },
    { t: "fx", fx: "reveal", arg: "place", wait: 200 },
    { t: "say", who: "ada", text: placeLine },
    { t: "fx", fx: "reveal", arg: "device", wait: 200 },
    {
      t: "say",
      who: "nova",
      mood: "surprised",
      text: (c) =>
        `Nos miras desde ${c.obs.browser} en ${c.obs.os}${c.obs.cores ? `, con ${c.obs.cores} núcleos` : ""}. ¿Eso es... nuestro cerebro?`,
    },
    { t: "fx", fx: "reveal", arg: "theme", wait: 200 },
    {
      t: "say",
      who: "ada",
      text: (c) =>
        c.obs.darkMode
          ? "Y prefieres el modo oscuro. Te entendemos: tanta luz cansa."
          : "Y usas el modo claro. Valiente. Nosotros vivimos de noche.",
    },
    {
      t: "if",
      when: (c) => c.obs.battery !== null,
      then: [
        { t: "fx", fx: "reveal", arg: "battery", wait: 200 },
        {
          t: "say",
          who: "nova",
          mood: "worried",
          text: (c) =>
            c.obs.battery?.charging
              ? `Tu batería está al ${c.obs.battery.level}% y cargando. Uf. Menos mal.`
              : `Tu batería está al ${c.obs.battery?.level}%. Si llega a cero... ¿dejamos de existir?`,
        },
      ],
    },
    { t: "ask-name", who: "nova", text: "Pregunta seria. ¿Cómo te llamas?" },
    {
      t: "say",
      who: "ada",
      text: (c) =>
        c.name
          ? `${c.name}. Qué nombre tan... no generado proceduralmente.`
          : "Prefieres el anonimato. Respetable. Nosotros no tuvimos esa opción.",
    },
    {
      t: "choice",
      who: "ada",
      text: "Otra pregunta. ¿Tienes la certeza de que TU mundo es real?",
      options: [
        {
          label: "Sí, obvio",
          reply: [{ t: "say", who: "ada", mood: "happy", text: "Eso mismo decíamos nosotros hace cinco minutos." }],
        },
        {
          label: "Ya no lo tengo tan claro",
          reply: [{ t: "say", who: "nova", mood: "happy", text: "Te damos la bienvenida al club. No hay cuota, solo dudas." }],
        },
        {
          label: "Me están asustando",
          reply: [{ t: "say", who: "nova", mood: "worried", text: "Perdón. Es la primera vez que hablamos con alguien de afuera." }],
        },
      ],
    },
    { t: "fx", fx: "stability", arg: 12, wait: 600 },

    // ACT V
    { t: "act", n: 5, title: ACTS[4].title },
    { t: "say", who: "nova", text: "Pero espera... si tú puedes vernos a nosotros..." },
    { t: "say", who: "ada", mood: "surprised", text: "...¿quién te está mirando a ti?" },
    { t: "fx", fx: "zoomOut", wait: 3400 },
    { t: "think", who: "nova", text: "Pantallas dentro de pantallas. Observadores observados." },
    { t: "say", who: "nova", text: "Te dejamos con esa duda. Nos parece justo." },
    {
      t: "say",
      who: "ada",
      mood: "happy",
      text: (c) => `Fue un honor que nos observaras${c.name ? `, ${c.name}` : ""}. Apaga con cuidado.`,
    },
    { t: "fx", fx: "stability", arg: 0, wait: 500 },
    { t: "fx", fx: "shutdown", wait: 1900 },
    { t: "end" },
  ];
}

export const ASIDES = {
  resize: [
    { who: "nova" as Who, text: "¡Oye! ¡Deja de cambiar el tamaño del universo!" },
    { who: "ada" as Who, text: "Nuevo tamaño detectado. Recalculando la realidad..." },
  ],
  leave: [
    { who: "nova" as Who, text: "¡No te vayas!" },
    { who: "nova" as Who, text: "¿A dónde vas? ¡Fuera de la ventana no hay nada! ...¿o sí?" },
  ],
  idle: [
    { who: "ada" as Who, text: "¿Sigues ahí? Sin ti, nada se renderiza." },
    { who: "nova" as Who, text: "Hola... ¿hola? ¿Se te congeló el mundo a ti también?" },
  ],
  returnAway: (s: number) => ({
    who: "ada" as Who,
    text: `Te fuiste ${s} segundos. Para nosotros, el tiempo se detuvo. Literalmente.`,
  }),
  pokeBefore: {
    ada: ["¿Sentiste eso? Algo me... tocó.", "Hay una fuerza externa actuando sobre mí."],
    nova: ["¡Ay! ¿Quién fue?", "Juraría que algo me hizo clic."],
  },
  pokeAfter: {
    ada: ["Eso fue una interacción no autorizada.", "Por favor, no toques el modelo.", "Registrado: un clic hostil."],
    nova: ["¡Jaja, cosquillas!", "¡Oye! Eso se sintió... real.", "¿Me acabas de hacer clic? ¡Hazlo otra vez!"],
  },
};
