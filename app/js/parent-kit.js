// Bendri tėvų zonos įrankiai: mygtukas, balso įrašymas, nuotraukos sumažinimas.
import { button as baseButton } from './ui.js';
import { record } from './mic.js';

// Tėvų zona slenkama, todėl mygtukai veikia tik pilnai paspaudus ('click'), o ne vos palietus.
// Be to, failo pasirinkimo langą naršyklė atidaro tik po 'click'.
export function button(cls, content, fn) {
  const b = baseButton(cls, content);
  if (fn) b.addEventListener('click', fn);
  return b;
}

// Įrašymo mygtukas: pirmas paspaudimas pradeda, antras (arba praėjus sec) – baigia ir atiduoda onBlob(blob)
export function recorder(label, sec, onBlob, cls = 'p-btn rec') {
  let rec = null;
  const btn = button(cls, label, async () => {
    if (rec) { rec.stop(); return; }
    try { rec = await record(sec); }
    catch { alert('Nepavyko įjungti mikrofono. Leiskite naršyklei naudoti mikrofoną.'); return; }
    btn.innerHTML = cls.includes('small') ? '⏹' : '⏹ Sustabdyti'; btn.classList.add('on');
    const blob = await rec.done;
    rec = null; btn.innerHTML = label; btn.classList.remove('on');
    onBlob(blob);
  });
  return btn;
}

// Failas -> sumažinta JPEG nuotrauka (data URL). square – iškerpamas kvadratas, kitaip tik sumažinama iki max taškų
export async function shrinkPhoto(file, max = 360, square = true) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const c = document.createElement('canvas'), g = c.getContext('2d');
    if (square) {
      c.width = c.height = max;
      const side = Math.min(img.width, img.height);
      // šiek tiek aukščiau centro – veidai dažniausiai viršutinėje dalyje
      const sx = (img.width - side) / 2, sy = Math.max(0, (img.height - side) / 2 - (img.height - side) * 0.25);
      g.drawImage(img, sx, sy, side, side, 0, 0, max, max);
    } else {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      g.drawImage(img, 0, 0, c.width, c.height);
    }
    return c.toDataURL('image/jpeg', 0.85);
  } finally { URL.revokeObjectURL(url); }
}

// Paslėptas failo laukas ir jį atidarantis mygtukas
export function photoButton(label, cls, onPhoto, max, square) {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = 'image/*'; input.hidden = true;
  input.addEventListener('change', async () => {
    const f = input.files?.[0];
    if (!f) return;
    input.value = '';
    let data;
    try { data = await shrinkPhoto(f, max, square); } catch { alert('Nepavyko įkelti šios nuotraukos. Pabandykite kitą (JPG arba PNG).'); return; }
    onPhoto(data);
  });
  const b = button(cls, label, () => input.click());
  b.appendChild(input);
  return b;
}
