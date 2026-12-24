const V = window.__lelelilo_build;
let ctx = null, node = null, starting = false;
async function start() {
  if (ctx) { if (ctx.state !== 'running' && document.visibilityState === 'visible') ctx.resume().catch(() => {}); return; }
  if (starting) return;
  starting = true;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC({ latencyHint: 'interactive' });
    ctx.resume().catch(() => {});
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {  }
    const [wasm] = await Promise.all([fetch(`pkg/ears.wasm?v=${V}`).then(r => r.arrayBuffer()), ctx.audioWorklet.addModule(`ears.js?v=${V}`)]);
    const n = new AudioWorkletNode(ctx, 'ears', { numberOfInputs: 0, outputChannelCount: [2] });
    n.connect(ctx.destination);
    const way = new MessageChannel();
    n.port.postMessage({ wasm, seed: Date.now() }, [way.port2]);
    const worker = new Worker(`unpack.js?v=${V}`);
    worker.postMessage({ wasm, url: `sound.pak?v=${V}` }, [way.port1]);
    node = n;
    window.__lelelilo_sound = ctx;
  } catch (e) { console.warn('no sound: ' + (e && e.message || e)); }
}
for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(type, start, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.visibilityState === 'hidden') ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {});
});
let last = 0;
window.__lelelilo_hear = (cues, lines, mood) => {
  if (!node) return;
  const now = performance.now(), some = cues.length || lines.length;
  if (!some && now - last < 50) return;
  last = now;
  node.port.postMessage({ cues, lines, mood });
};
const probe = document.createElement('div');
probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;inset:0;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
document.body.append(probe);
const edges = () => { const s = getComputedStyle(probe), p = k => parseFloat(s[`padding${k}`]) || 0; window.__lelelilo_edges = [p('Left'), p('Top'), p('Right'), p('Bottom')]; };
edges();
for (const type of ['resize', 'orientationchange', 'fullscreenchange']) addEventListener(type, () => { edges(); setTimeout(edges, 400); });
