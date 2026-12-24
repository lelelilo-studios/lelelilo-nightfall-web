onmessage = async ({ data: { wasm, url }, ports: [ears] }) => {
  const x = (await WebAssembly.instantiate(wasm, {})).instance.exports;
  const res = await fetch(url);
  if (!res.ok) return;
  const pack = await res.arrayBuffer(), v = new DataView(pack), text = new TextDecoder();
  const n = v.getUint32(4, true), list = [];
  for (let i = 0, at = 8; i < n; i++) {
    const l = v.getUint16(at, true), name = text.decode(new Uint8Array(pack, at + 2, l));
    list.push({ name, from: v.getUint32(at + 2 + l, true), long: v.getUint32(at + 6 + l, true) }); at += 10 + l;
  }
  const late = f => f.name.includes('bed_') ? 2 : f.name.startsWith('voice') ? 1 : 0;
  list.sort((a, b) => late(a) - late(b));
  for (const f of list) {
    new Uint8Array(x.memory.buffer, x.room(f.long), f.long).set(new Uint8Array(pack, f.from, f.long));
    const count = x.unpack(); if (!count) continue;
    const samples = new Int16Array(x.memory.buffer, x.unpacked(), count).slice();
    ears.postMessage({ name: f.name, samples, rate: x.unpacked_rate() }, [samples.buffer]);
  }
  close();
};
