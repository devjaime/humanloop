import type { LabEventCode } from "./engine/types";

/** Small synthesizer for the mechanical sounds of the bench. */
export class LabSound {
  enabled = true;
  private ctx: AudioContext | null = null;
  private siren: { osc: OscillatorNode; lfo: OscillatorNode; gain: GainNode } | null = null;

  /** Must be called from a user gesture, as browsers require. */
  unlock() {
    if (typeof window === "undefined" || !window.AudioContext) return;
    this.ctx ??= new AudioContext();
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  play(code: LabEventCode) {
    switch (code) {
      case "relayClick": return this.noise(0.025, 3200, 0.16);
      case "switchClick": return this.noise(0.02, 2200, 0.14);
      case "lockClick": return this.noise(0.06, 900, 0.3);
      case "breakerTrip": return this.noise(0.16, 600, 0.5);
      case "boot": return this.beep();
      case "ledBurnt":
      case "resistorBurnt":
      case "overvoltage":
      case "fuseBlown": return this.noise(0.22, 1400, 0.45);
      default:
    }
  }

  setSiren(on: boolean) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (on && this.enabled && !this.siren) {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.value = 950;
      lfo.frequency.value = 1.6;
      depth.gain.value = 320;
      gain.gain.value = 0.025;
      lfo.connect(depth).connect(osc.frequency);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      lfo.start();
      this.siren = { osc, lfo, gain };
    } else if ((!on || !this.enabled) && this.siren) {
      this.siren.osc.stop();
      this.siren.lfo.stop();
      this.siren.gain.disconnect();
      this.siren = null;
    }
  }

  dispose() {
    this.setSiren(false);
    void this.ctx?.close();
    this.ctx = null;
  }

  private noise(seconds: number, freq: number, volume: number) {
    const ctx = this.ctx;
    if (!ctx || !this.enabled) return;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
  }

  private beep() {
    const ctx = this.ctx;
    if (!ctx || !this.enabled) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(1320, ctx.currentTime + 0.07);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.22);
  }
}
