class Ears extends AudioWorkletProcessor {
  constructor() {
    super();
    this.queue = [];
    this.port.onmessage = e => this.take(e.data, e.ports);
  }
  bytes(n) { const at = this.x.room(n); return new Uint8Array(this.x.memory.buffer, at, n); }
  take(m, ports) {
    if (m.wasm) {
      const x = new WebAssembly.Instance(new WebAssembly.Module(m.wasm), {}).exports;
      x.start(sampleRate, m.seed >>> 0);
      this.x = x;
      ports[0].onmessage = e => this.keep(e.data);
      this.queue.forEach(q => this.take(q)); this.queue = [];
    } else if (!this.x) { if (this.queue.length < 50) this.queue.push(m); }
    else {
      if (m.mood) { this.bytes(m.mood.byteLength).set(new Uint8Array(m.mood.buffer)); this.x.mood(); }
      const c = m.cues; if (c) for (let i = 0; i + 3 < c.length; i += 4) this.x.cue(c[i], c[i + 1], c[i + 2], c[i + 3]);
      if (m.lines) for (const l of m.lines) this.x.say(l);
    }
  }
  keep({ name, samples, rate }) {
    const n = new Uint8Array(name.length); for (let i = 0; i < n.length; i++) n[i] = name.charCodeAt(i);
    const b = this.bytes(n.length + samples.byteLength); b.set(n); b.set(new Uint8Array(samples.buffer), n.length);
    this.x.keep(n.length, rate);
  }
  process(_, [out]) {
    if (!this.x) return true;
    const n = out[0].length;
    this.x.fill(n);
    for (let i = 0; i < out.length && i < 2; i++) out[i].set(new Float32Array(this.x.memory.buffer, this.x.channel(i), n));
    return true;
  }
}
registerProcessor('ears', Ears);
