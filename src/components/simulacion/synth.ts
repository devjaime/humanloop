import type { Who } from "./types";

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

/** Tiny WebAudio synth: no audio files, everything is generated on the fly. */
export function createSynth() {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let muted = false;
  let drone: { stop: () => void } | null = null;

  const ensure = (): AudioContext | null => {
    if (typeof window === "undefined") return null;
    if (!ctx) {
      const AC = window.AudioContext || (window as WebkitWindow).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.6;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  };

  const tone = (freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, delay = 0) => {
    const ac = ensure();
    if (!ac || !master || muted) return;
    const t = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  };

  const noise = (dur: number, vol: number, freq: number) => {
    const ac = ensure();
    if (!ac || !master || muted) return;
    const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (Math.random() > 0.7 ? 1 : 0.3);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    src.connect(filter).connect(gain).connect(master);
    src.start();
  };

  return {
    unlock: () => void ensure(),
    isMuted: () => muted,
    setMuted(m: boolean) {
      muted = m;
      if (ctx && master) master.gain.setTargetAtTime(m ? 0 : 0.6, ctx.currentTime, 0.05);
    },
    blip(who: Who) {
      const base = who === "ada" ? 640 : 430;
      tone(base + Math.random() * 140, 0.05, who === "ada" ? "square" : "triangle", 0.035);
    },
    boot() {
      [262, 330, 392, 523].forEach((f, i) => tone(f, 0.35, "sine", 0.08, undefined, i * 0.11));
    },
    whoosh() {
      noise(0.9, 0.12, 900);
      tone(180, 0.9, "sine", 0.05, 60);
    },
    glitch(level = 1) {
      noise(level > 1 ? 0.6 : 0.25, level > 1 ? 0.35 : 0.2, 2400);
      tone(level > 1 ? 90 : 140, 0.2, "sawtooth", 0.06, 40);
    },
    thud() {
      tone(120, 0.25, "sine", 0.2, 45);
      noise(0.15, 0.2, 400);
    },
    select() {
      tone(520, 0.08, "sine", 0.08);
      tone(780, 0.12, "sine", 0.08, undefined, 0.07);
    },
    chirp() {
      tone(2400, 0.06, "sine", 0.03, 3200);
      tone(2600, 0.06, "sine", 0.03, 3400, 0.1);
    },
    powerDown() {
      tone(440, 1.2, "sawtooth", 0.07, 30);
      noise(0.4, 0.15, 3000);
    },
    drone(on: boolean) {
      if (!on) {
        drone?.stop();
        drone = null;
        return;
      }
      const ac = ensure();
      if (!ac || !master || drone) return;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.0001, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.05, ac.currentTime + 2.5);
      const filter = ac.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 320;
      const oscs = [55, 55.6, 82.4].map((f) => {
        const o = ac.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = f;
        o.connect(filter);
        o.start();
        return o;
      });
      filter.connect(gain).connect(master);
      drone = {
        stop: () => {
          if (!ctx) return;
          gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4);
          oscs.forEach((o) => o.stop(ctx!.currentTime + 1.6));
        },
      };
    },
    dispose() {
      drone?.stop();
      drone = null;
      void ctx?.close();
      ctx = null;
      master = null;
    },
  };
}

export type Synth = ReturnType<typeof createSynth>;
