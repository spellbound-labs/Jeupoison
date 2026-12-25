// Interface : dialogues, énigmes, cadenas, compteurs.
import { audio, canRead } from './audio.js';
import { voice as read, hush } from './voice.js';
export const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const fmt = s => s.replace(/suis-je/g, 'suis\u2011je').replace(/ ([?!:])/g, '\u00a0$1').replace(/\*(.+?)\*/g, '<em>$1</em>');

export function card(who, text) {
  const d = $('dlg'); d.innerHTML = ''; d.classList.remove('hide');
  const c = el('div', 'card pop'); c.append(el('div', 'who', who));
  if (canRead) { const b = el('button', 'rd', '<svg style="color:#5b2a00"><use href="#i-say"/></svg>'); b.setAttribute('aria-label', 'Écouter'); b.onclick = e => { e.stopPropagation(); read(text()); }; c.append(b); }
  const p = el('p', 'txt'); c.append(p); d.append(c); return { c, p };
}
export const closeDlg = () => { hush(); $('dlg').classList.add('hide'); $('dlg').innerHTML = ''; };

export async function say(who, lines, o = {}) {
  o.start?.();
  for (const line of [].concat(lines)) {
    const { c, p } = card(who, () => line); read(line); const b = el('button', 'big alt nx', o.auto ? 'OK !' : 'Suite'); c.append(b);
    let n = 0, done = false; const raw = line.replace(/\*/g, ''), full = fmt(line);
    p.innerHTML = '<span style="visibility:hidden">' + full + '</span>'; p.style.position = 'relative'; const ov = el('span'); ov.style.cssText = 'position:absolute;inset:0'; p.append(ov);
    const iv = setInterval(() => { n += 2; if (n % 6 === 0) audio.blip(o.pitch || 1); if (n >= raw.length) fin(); else ov.textContent = raw.slice(0, n); }, 28);
    const fin = () => { clearInterval(iv); if (!done) { done = true; p.innerHTML = full; o.talk?.(false); } };
    o.talk?.(true);
    await new Promise(r => { c.onclick = () => { if (!done) return fin(); audio.tap(); hush(); r(); }; UI.next = () => c.click(); }); UI.next = null; fin();
  }
  o.talk?.(false); if (!o.keep) closeDlg();
}
export function ask(who, q, rd = read) { // q : {q, a:[bonne, ...], }  → true/false
  const opts = q.a.map((t, i) => ({ t, ok: i === 0 })).sort(() => Math.random() - .5);
  const { c, p } = card(who, () => q.q); p.innerHTML = fmt(q.q); rd(q.q); p.style.minHeight = '0'; const g = el('div', 'opts'); c.append(g);
  return new Promise(r => opts.forEach(o => { const b = el('button', 'big', o.t); b.dataset.ok = o.ok ? 1 : 0; b.onclick = () => { [...g.children].forEach(x => { x.disabled = true; if (x !== b) x.classList.add('no'); }); hush(); o.ok ? audio.good() : audio.bad(); setTimeout(() => { closeDlg(); r(o.ok); }, 650); }; g.append(b); }));
}
export function dials(who, text, labels) { // cadenas à chiffres → tableau ou null
  const { c, p } = card(who, () => text + ' ' + labels.join(', ')); p.innerHTML = fmt(text); p.style.minHeight = '0'; const v = labels.map(() => 0), row = el('div', 'dials'); c.append(row);
  labels.forEach((l, i) => { const d = el('div', 'dial'), up = el('button', '', '<svg viewBox="0 0 22 14"><path d="M11 2l9 10H2z" fill="#5b2a00"/></svg>'), out = el('output', '', '0'), dn = el('button', '', '<svg viewBox="0 0 22 14"><path d="M11 12L2 2h18z" fill="#5b2a00"/></svg>'); up.setAttribute('aria-label', 'Plus : ' + l); dn.setAttribute('aria-label', 'Moins : ' + l); const s = k => { v[i] = (v[i] + k + 10) % 10; out.textContent = v[i]; audio.tap(); }; up.onclick = () => s(1); dn.onclick = () => s(-1); d.append(up, out, dn, el('p', '', l)); row.append(d); });
  const b = el('div', 'opts'); b.style.gridTemplateColumns = '1fr 1fr'; const no = el('button', 'big', 'Plus tard'), ok = el('button', 'big', 'Ouvrir !'); ok.id = 'dialok'; b.append(no, ok); c.append(b);
  return new Promise(r => { no.onclick = () => { closeDlg(); r(null); }; ok.onclick = () => { closeDlg(); r(v); }; });
}
let ft;
export const UI = {
  hearts(n, m) { const h = $('hearts'); h.classList.toggle('hide', !m); h.innerHTML = Array.from({ length: m || 0 }, (_, i) => `<svg class="${i < n ? '' : 'no'}"><use href="#i-heart"/></svg>`).join(''); bump(h); },
  gems(n) { $('ng').textContent = n; },
  power(k) { const v = Math.round(k * 50) * 2; if (v !== this._p) { this._p = v; $('act').style.setProperty('--cd', v + '%'); } },
  supG(k, on) { const v = Math.round(k * 50) + (on ? 1000 : 0); if (v === this._s) return; this._s = v; const b = $('supG'); b.firstElementChild.style.width = Math.round(k * 100) + '%'; b.classList.toggle('on', on || k >= 1); },
  superB(k) { const v = k >= 1; if (v === this._b) return; this._b = v; const s = $('sup'); s.classList.toggle('hide', k < 1); },
  prog(k) { const v = Math.round(k * 100); if (v === this._g2) return; this._g2 = v; $('prog').firstElementChild.style.width = Math.round(k * 100) + '%'; $('prog').classList.toggle('hide', k < 0); },
  boss(name, seg) { const b = $('boss'); b.classList.toggle('hide', !name); if (name) b.innerHTML = `<b>${name}</b><div>${seg.map(q => `<i><u style="width:${Math.max(0, q.v) * 100}%;background:${q.c}"></u></i>`).join('')}</div>`; },
  next: null,
  
  goal(t) { if (this._g !== t) { this._g = t; $('goal').innerHTML = fmt(t || ''); $('goal').classList.toggle('hide', !t); } },
  room(n) { $('found').classList.add('hide'); const r = $('room'); r.textContent = n; r.classList.add('on'); clearTimeout(r._t); r._t = setTimeout(() => r.classList.remove('on'), 1900); },
  toast(t) { this.room(t); },
  found(top, name, icon = 'poop') { const f = $('found'); f.innerHTML = `<svg><use href="#i-${icon}"/></svg><b>${top}</b>${name}`; $('room').classList.remove('on'); f.classList.remove('hide', 'pop'); void f.offsetWidth; f.classList.add('pop'); clearTimeout(ft); ft = setTimeout(() => f.classList.add('hide'), 2100); },
  action(l) { if (this._a === l) return; this._a = l; $('act').classList.toggle('hide', !l); if (l) $('act').textContent = l; },
  sound() { $('snd').innerHTML = `<svg style="color:#fff"><use href="#i-${audio.muted ? 'mute' : 'say'}"/></svg>`; },
  banner(t, big) { const b = $('banner'); if (!t) return b.classList.add('hide'); b.classList.remove('hide', 'pop'); void b.offsetWidth; b.classList.add('pop'); b.classList.toggle('xl', !!big); b.innerHTML = fmt(t); },
  slots(list) { const s = $('slots'); s.classList.toggle('hide', !list); if (list) s.innerHTML = list.map(q => `<i style="${q.c ? 'background:' + q.c : ''}" class="${q.on ? 'on' : ''}${q.next ? ' nxt' : ''}">${q.t || ''}</i>`).join(''); },
};
function bump(e) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
export { el, fmt };
