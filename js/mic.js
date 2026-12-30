// Mikrofonas: balso įrašymas tėvų zonoje ir vaiko knygelėse. Vienu metu įrašinėjama tik vienoje vietoje. Įrašai lieka planšetėje.
import { audioCtx } from './audio.js';

let active = null;
// Pradeda įrašymą (klaida – jei mikrofonas neleidžiamas). Grąžina { stop(), done, level() }:
// done – Promise su įrašu (Blob) arba null, jei nieko neįrašyta; level() – balso garsumas 0..1.
export async function record(sec) {
  active?.stop();
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const chunks = [], mr = new MediaRecorder(stream);
  let finish, meter = null, source = null;
  const done = new Promise(r => { finish = r; }), rec = { done, stop() { if (mr.state !== 'inactive') mr.stop(); }, level() {
    if (!meter) return 0;
    const d = new Uint8Array(meter.fftSize); meter.getByteTimeDomainData(d);
    return Math.min(1, Math.sqrt(d.reduce((a, v) => a + (v - 128) ** 2, 0) / d.length) / 40);
  } };
  try { source = audioCtx().createMediaStreamSource(stream); meter = audioCtx().createAnalyser(); meter.fftSize = 512; source.connect(meter); } catch { meter = null; }
  mr.ondataavailable = e => e.data.size && chunks.push(e.data);
  const timer = setTimeout(() => rec.stop(), sec * 1000);
  mr.onstop = () => {
    clearTimeout(timer); source?.disconnect();
    stream.getTracks().forEach(t => t.stop());
    if (active === rec) active = null;
    const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
    finish(blob.size > 1000 ? blob : null);
  };
  mr.start();
  active = rec;
  return rec;
}
