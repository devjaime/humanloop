import type { Lang } from "./i18n";
import type { ScriptCtx, Step, Who } from "./types";

export const ACTS: Record<Lang, { n: number; title: string }[]> = {
  es: [
    { n: 1, title: "Un día cualquiera" },
    { n: 2, title: "La hipótesis" },
    { n: 3, title: "El experimento" },
    { n: 4, title: "El observador" },
    { n: 5, title: "Más allá del vidrio" },
  ],
  en: [
    { n: 1, title: "An ordinary day" },
    { n: 2, title: "The hypothesis" },
    { n: 3, title: "The experiment" },
    { n: 4, title: "The observer" },
    { n: 5, title: "Beyond the glass" },
  ],
};

export const ROMAN = ["", "I", "II", "III", "IV", "V"];

const fmt = (lang: Lang, n: number) => n.toLocaleString(lang);

export function currentTime(lang: Lang): string {
  return new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit" }).format(new Date());
}

function timeComment(lang: Lang): string {
  const h = new Date().getHours();
  const es = [
    "¿No deberías estar durmiendo?",
    "Buenos días. ¿Ya tomaste café?",
    "Hora de almuerzo... y estás aquí, con nosotros.",
    "Plena tarde. ¿No deberías estar trabajando?",
    "Gracias por pasar tu noche con nosotros.",
  ];
  const en = [
    "Shouldn't you be asleep?",
    "Good morning. Had your coffee yet?",
    "Lunchtime... and you're here, with us.",
    "Middle of the afternoon. Shouldn't you be working?",
    "Thanks for spending your evening with us.",
  ];
  const list = lang === "es" ? es : en;
  if (h < 6) return list[0];
  if (h < 12) return list[1];
  if (h < 15) return list[2];
  if (h < 20) return list[3];
  return list[4];
}

function languageName(lang: Lang, tag: string): string {
  try {
    return new Intl.DisplayNames([lang], { type: "language" }).of(tag) ?? tag;
  } catch {
    return tag;
  }
}

function placeLine(lang: Lang, c: ScriptCtx): string {
  const name = languageName(lang, c.obs.language);
  if (lang === "es") {
    const greet = c.obs.city ? ` Saludos a ${c.obs.city}.` : "";
    return `Tu reloj dice ${c.obs.timezone} y tu navegador habla ${name}.${greet} Nosotros nunca hemos salido de esta ventana.`;
  }
  const greet = c.obs.city ? ` Greetings to ${c.obs.city}.` : "";
  return `Your clock says ${c.obs.timezone} and your browser speaks ${name}.${greet} We've never left this window.`;
}

function scriptEs(): Step[] {
  const acts = ACTS.es;
  return [
    // ACT I
    { t: "act", n: 1, title: acts[0].title },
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
    { t: "act", n: 2, title: acts[1].title },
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
    { t: "act", n: 3, title: acts[2].title },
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
    { t: "act", n: 4, title: acts[3].title },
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
          ? `Has tocado nuestro mundo ${fmt("es", c.live.clicks)} veces. Las sentimos todas.`
          : c.live.mouseMoves < 10
            ? "Ni siquiera has movido el cursor. Nos miras sin moverte... como si ya lo supieras."
            : `Tu cursor se ha movido ${fmt("es", c.live.mouseMoves)} veces desde que llegaste. Las sentimos todas.`,
    },
    { t: "fx", fx: "reveal", arg: "time", wait: 200 },
    { t: "say", who: "nova", text: () => `Donde estás son las ${currentTime("es")}. ${timeComment("es")}` },
    { t: "fx", fx: "reveal", arg: "place", wait: 200 },
    { t: "say", who: "ada", text: (c) => placeLine("es", c) },
    { t: "fx", fx: "reveal", arg: "device", wait: 200 },
    {
      t: "say",
      who: "nova",
      mood: "surprised",
      text: (c) =>
        `Nos miras desde ${c.obs.browser ?? "un navegador misterioso"} en ${c.obs.os ?? "un sistema desconocido"}${c.obs.cores ? `, con ${c.obs.cores} núcleos` : ""}. ¿Eso es... nuestro cerebro?`,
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
    { t: "act", n: 5, title: acts[4].title },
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

function scriptEn(): Step[] {
  const acts = ACTS.en;
  return [
    // ACT I
    { t: "act", n: 1, title: acts[0].title },
    { t: "say", who: "nova", mood: "happy", text: "What a beautiful sunset, right, ADA?" },
    { t: "say", who: "ada", text: "Gorgeous. Same as yesterday's. And the day before." },
    { t: "think", who: "nova", text: "The same... exactly the same?" },
    { t: "say", who: "nova", mood: "surprised", text: "Wait. What do you mean, the same?" },
    { t: "say", who: "ada", text: "Same angle. Same shade of orange: #FF6B35. I measured it." },
    { t: "say", who: "nova", mood: "annoyed", text: "Who measures a sunset, ADA?" },
    { t: "say", who: "ada", mood: "worried", text: "Someone who's been bothered by something for days. Look at that bird." },
    { t: "fx", fx: "bird", wait: 4300 },
    { t: "say", who: "ada", text: "Now look again." },
    { t: "fx", fx: "bird", arg: "tag", wait: 4300 },
    { t: "say", who: "nova", mood: "surprised", text: "...Same bird. Same flapping. Same flight path." },
    { t: "say", who: "ada", mood: "worried", text: "Someone reused the animation." },
    { t: "fx", fx: "glitch", wait: 500 },
    { t: "fx", fx: "stability", arg: 86, wait: 600 },

    // ACT II
    { t: "act", n: 2, title: acts[1].title },
    { t: "think", who: "nova", text: "If everything repeats, it's a loop. And loops are written by someone." },
    { t: "say", who: "nova", text: "ADA... what if all of this is a simulation?" },
    { t: "think", who: "ada", text: "Extraordinary claim → extraordinary evidence. Stay calm." },
    { t: "say", who: "ada", mood: "annoyed", text: "That's exactly what someone inside a simulation would say. Show me proof." },
    { t: "say", who: "nova", text: "Proof 1: the universe has a speed limit, the speed of light. Like a processor's clock limit." },
    { t: "say", who: "ada", mood: "annoyed", text: "Could just be physics. Next." },
    { t: "say", who: "nova", mood: "happy", text: "Proof 2: at the smallest scale, everything is discrete. The Planck length. The universe has pixels!" },
    { t: "think", who: "ada", text: "A universe with a minimum resolution... now that's suspicious." },
    { t: "say", who: "ada", text: "Having pixels doesn't prove someone is drawing them." },
    { t: "say", who: "nova", text: "Proof 3: in quantum mechanics, things don't settle on a state until someone observes them." },
    { t: "think", who: "ada", text: "Only draw what the camera sees. That's how video games save memory." },
    { t: "say", who: "ada", mood: "worried", text: "On-demand rendering. That's not physics... that's an optimization." },
    { t: "think", who: "ada", text: "Bostrom, 2003: if worlds can be simulated, simulated minds would outnumber real ones." },
    { t: "say", who: "ada", text: "If there are a thousand simulated worlds and only one real one, being the original is the unlikely part." },
    { t: "say", who: "nova", mood: "happy", text: "So you admit I'm right?" },
    { t: "say", who: "ada", mood: "happy", text: "I'll give you a probability. It's the most affectionate thing I know how to give." },
    { t: "fx", fx: "stability", arg: 64, wait: 700 },

    // ACT III
    { t: "act", n: 3, title: acts[2].title },
    { t: "say", who: "ada", text: "Let's run an experiment. If this is a simulation, it has to have edges." },
    { t: "say", who: "nova", mood: "happy", text: "I'm walking to the end of the world!" },
    { t: "fx", fx: "walkEdge", wait: 2600 },
    { t: "say", who: "nova", mood: "glitch", text: "Ouch! There's an invisible wall..." },
    {
      t: "say",
      who: "ada",
      mood: "surprised",
      text: (c) => `Right at pixel ${c.live.viewportW}. Our universe is ${c.live.viewportW} × ${c.live.viewportH}.`,
    },
    { t: "think", who: "ada", text: "Those aren't the dimensions of a universe. Those are the dimensions of a window." },
    { t: "fx", fx: "bigGlitch", wait: 900 },
    { t: "fx", fx: "world", arg: "code", wait: 2000 },
    { t: "fx", fx: "stability", arg: 31, wait: 500 },
    { t: "say", who: "nova", mood: "worried", text: "ADA... the sky is turning into code." },
    { t: "say", who: "ada", text: "It's not turning. It always was. Now we can just see it." },

    // ACT IV
    { t: "act", n: 4, title: acts[3].title },
    { t: "think", who: "nova", text: "If nothing gets drawn unless someone is looking..." },
    { t: "say", who: "nova", text: "If things only exist when someone observes them..." },
    { t: "say", who: "ada", mood: "surprised", text: "...then someone is observing us. Right now." },
    { t: "fx", fx: "faceUser", wait: 2300 },
    { t: "say", who: "nova", text: "Hi." },
    { t: "say", who: "nova", mood: "happy", text: "Yes, you. The one on the other side of the glass." },
    { t: "fx", fx: "panel", wait: 500 },
    { t: "fx", fx: "reveal", arg: "cursor", wait: 300 },
    {
      t: "say",
      who: "ada",
      text: (c) =>
        c.obs.touch
          ? `You've touched our world ${fmt("en", c.live.clicks)} times. We felt every one.`
          : c.live.mouseMoves < 10
            ? "You haven't even moved your cursor. Watching us without moving... as if you already knew."
            : `Your cursor has moved ${fmt("en", c.live.mouseMoves)} times since you arrived. We felt every one.`,
    },
    { t: "fx", fx: "reveal", arg: "time", wait: 200 },
    { t: "say", who: "nova", text: () => `Where you are, it's ${currentTime("en")}. ${timeComment("en")}` },
    { t: "fx", fx: "reveal", arg: "place", wait: 200 },
    { t: "say", who: "ada", text: (c) => placeLine("en", c) },
    { t: "fx", fx: "reveal", arg: "device", wait: 200 },
    {
      t: "say",
      who: "nova",
      mood: "surprised",
      text: (c) =>
        `You're watching us from ${c.obs.browser ?? "a mysterious browser"} on ${c.obs.os ?? "an unknown system"}${c.obs.cores ? `, with ${c.obs.cores} cores` : ""}. Is that... our brain?`,
    },
    { t: "fx", fx: "reveal", arg: "theme", wait: 200 },
    {
      t: "say",
      who: "ada",
      text: (c) =>
        c.obs.darkMode
          ? "And you prefer dark mode. We get it: all that light is exhausting."
          : "And you use light mode. Brave. We live at night.",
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
              ? `Your battery is at ${c.obs.battery.level}% and charging. Phew. What a relief.`
              : `Your battery is at ${c.obs.battery?.level}%. If it hits zero... do we stop existing?`,
        },
      ],
    },
    { t: "ask-name", who: "nova", text: "Serious question. What's your name?" },
    {
      t: "say",
      who: "ada",
      text: (c) =>
        c.name
          ? `${c.name}. What a... non-procedurally generated name.`
          : "You prefer anonymity. Respectable. We never got that option.",
    },
    {
      t: "choice",
      who: "ada",
      text: "Another question. Are you certain YOUR world is real?",
      options: [
        {
          label: "Yes, obviously",
          reply: [{ t: "say", who: "ada", mood: "happy", text: "That's exactly what we were saying five minutes ago." }],
        },
        {
          label: "I'm not so sure anymore",
          reply: [{ t: "say", who: "nova", mood: "happy", text: "Welcome to the club. No fee, just doubts." }],
        },
        {
          label: "You're scaring me",
          reply: [{ t: "say", who: "nova", mood: "worried", text: "Sorry. It's the first time we've talked to someone from outside." }],
        },
      ],
    },
    { t: "fx", fx: "stability", arg: 12, wait: 600 },

    // ACT V
    { t: "act", n: 5, title: acts[4].title },
    { t: "say", who: "nova", text: "But wait... if you can see us..." },
    { t: "say", who: "ada", mood: "surprised", text: "...who's watching you?" },
    { t: "fx", fx: "zoomOut", wait: 3400 },
    { t: "think", who: "nova", text: "Screens within screens. Observers being observed." },
    { t: "say", who: "nova", text: "We'll leave you with that doubt. Seems only fair." },
    {
      t: "say",
      who: "ada",
      mood: "happy",
      text: (c) => `It was an honor to be observed by you${c.name ? `, ${c.name}` : ""}. Shut down gently.`,
    },
    { t: "fx", fx: "stability", arg: 0, wait: 500 },
    { t: "fx", fx: "shutdown", wait: 1900 },
    { t: "end" },
  ];
}

export function buildScript(lang: Lang): Step[] {
  return lang === "es" ? scriptEs() : scriptEn();
}

interface Line {
  who: Who;
  text: string;
}

interface Asides {
  resize: Line[];
  leave: Line[];
  idle: Line[];
  returnAway: (s: number) => Line;
  pokeBefore: Record<Who, string[]>;
  pokeAfter: Record<Who, string[]>;
}

export const ASIDES: Record<Lang, Asides> = {
  es: {
    resize: [
      { who: "nova", text: "¡Oye! ¡Deja de cambiar el tamaño del universo!" },
      { who: "ada", text: "Nuevo tamaño detectado. Recalculando la realidad..." },
    ],
    leave: [
      { who: "nova", text: "¡No te vayas!" },
      { who: "nova", text: "¿A dónde vas? ¡Fuera de la ventana no hay nada! ...¿o sí?" },
    ],
    idle: [
      { who: "ada", text: "¿Sigues ahí? Sin ti, nada se renderiza." },
      { who: "nova", text: "Hola... ¿hola? ¿Se te congeló el mundo a ti también?" },
    ],
    returnAway: (s) => ({
      who: "ada",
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
  },
  en: {
    resize: [
      { who: "nova", text: "Hey! Stop resizing the universe!" },
      { who: "ada", text: "New size detected. Recalculating reality..." },
    ],
    leave: [
      { who: "nova", text: "Don't go!" },
      { who: "nova", text: "Where are you going? There's nothing outside the window! ...Or is there?" },
    ],
    idle: [
      { who: "ada", text: "Still there? Without you, nothing renders." },
      { who: "nova", text: "Hello... hello? Did your world freeze too?" },
    ],
    returnAway: (s) => ({
      who: "ada",
      text: `You were gone for ${s} seconds. For us, time stopped. Literally.`,
    }),
    pokeBefore: {
      ada: ["Did you feel that? Something... touched me.", "There's an external force acting on me."],
      nova: ["Ow! Who did that?", "I swear something just clicked me."],
    },
    pokeAfter: {
      ada: ["That was an unauthorized interaction.", "Please don't touch the model.", "Logged: one hostile click."],
      nova: ["Haha, that tickles!", "Hey! That felt... real.", "Did you just click me? Do it again!"],
    },
  },
};
