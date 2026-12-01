import { GLOSSARY } from './glossary.js';
import { PASSAGES } from './passages.js';
import { tokenize, normalizeWord } from './scoring.js';

const KEY = 'lee.verify.v1';
let state = { who: '', answers: {}, added: [] }; // answers[word] = { status: 'ok'|'fix'|'no', cbk }
try { state = { ...state, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* fresh */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ } };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Which passage (and sentence) each word comes from, so the speaker sees it in context.
function contextFor(word) {
  for (const p of PASSAGES) {
    const sentence = p.text.split(/(?<=[.!?])\s+/).find((s) => tokenize(s).some((t) => normalizeWord(t) === word));
    if (sentence) return { lang: p.language, sentence };
  }
  return { lang: '', sentence: '' };
}

// New (unverified) words first; already-verified words only when "show all" is ticked.
const toCheck = Object.keys(GLOSSARY).filter((w) => GLOSSARY[w].verified !== true);
const alreadyVerified = Object.keys(GLOSSARY).filter((w) => GLOSSARY[w].verified === true);
let words = toCheck.length ? toCheck : alreadyVerified;
const showAll = document.getElementById('showall');
showAll.addEventListener('change', () => { words = showAll.checked || !toCheck.length ? [...toCheck, ...alreadyVerified] : toCheck; render(); });
const list = document.getElementById('list');
const who = document.getElementById('who');
who.value = state.who || '';
who.addEventListener('input', () => { state.who = who.value; save(); output(); });

function render() {
  list.innerHTML = words.map((w, i) => {
    const a = state.answers[w];
    const ctx = contextFor(w);
    const hl = esc(ctx.sentence).replace(new RegExp(`(^|[^\\p{L}])(${w})(?=[^\\p{L}]|$)`, 'iu'), '$1<mark>$2</mark>');
    return `
      <section class="card word ${a ? a.status : ''}" data-w="${esc(w)}">
        <div class="row between"><span class="src">${esc(w)}</span><span class="tag">${i + 1}/${words.length} · ${esc(ctx.lang)}${GLOSSARY[w].verified ? ' · already verified' : ' · NEW'}</span></div>
        ${ctx.sentence ? `<div class="muted small">“${hl}”</div>` : ''}
        <div class="cbk">Chavacano: <b>${esc(a?.status === 'fix' ? a.cbk : GLOSSARY[w].cbk)}</b></div>
        <div class="choices">
          <button class="btn ${a?.status === 'ok' ? 'go' : 'ghost'}" data-s="ok">✓ Tama</button>
          <button class="btn ${a?.status === 'fix' ? '' : 'ghost'}" data-s="fix">✏️ Fix</button>
          <button class="btn ${a?.status === 'no' ? 'warn' : 'ghost'}" data-s="no">✗ Remove</button>
        </div>
        ${a?.status === 'fix' ? `<input data-fix value="${esc(a.cbk)}" aria-label="Correct Chavacano for ${esc(w)}">` : ''}
      </section>`;
  }).join('') + state.added.map((x, i) => `
      <section class="card word ok"><div class="row between"><span class="src">${esc(x.w)}</span><button class="link danger" data-del="${i}">remove</button></div>
      <div class="cbk">Chavacano: <b>${esc(x.c)}</b> <span class="tag">added</span></div></section>`).join('');
  progress();
  output();
}

function progress() {
  const base = toCheck.length ? toCheck : alreadyVerified;
  const done = base.filter((w) => state.answers[w]).length;
  document.getElementById('count').textContent = toCheck.length ? `${done} of ${base.length} new words checked` : 'All words are verified ✓';
  document.getElementById('bar').style.width = `${base.length ? (done / base.length) * 100 : 100}%`;
}

function results() {
  const lines = [`CHAVACANO CHECK by ${state.who || '(no name)'} on ${new Date().toLocaleString()}`];
  for (const w of [...toCheck, ...alreadyVerified]) {
    const a = state.answers[w];
    // Already-verified words are only reported if the speaker changed their answer to Fix or Remove.
    if (GLOSSARY[w].verified && (!a || a.status === 'ok')) continue;
    if (!a) lines.push(`?  ${w} = ${GLOSSARY[w].cbk}   (not checked)`);
    else if (a.status === 'ok') lines.push(`OK ${w} = ${GLOSSARY[w].cbk}`);
    else if (a.status === 'fix') lines.push(`FIX ${w} = ${a.cbk}   (was: ${GLOSSARY[w].cbk})`);
    else lines.push(`REMOVE ${w}`);
  }
  for (const x of state.added) lines.push(`ADD ${normalizeWord(x.w)} = ${x.c}`);
  return lines.join('\n');
}
const output = () => { document.getElementById('out').value = results(); };

list.addEventListener('click', (e) => {
  const del = e.target.closest('[data-del]');
  if (del) { state.added.splice(Number(del.dataset.del), 1); save(); render(); return; }
  const b = e.target.closest('[data-s]');
  if (!b) return;
  const w = b.closest('[data-w]').dataset.w;
  const s = b.dataset.s;
  state.answers[w] = s === 'fix' ? { status: 'fix', cbk: state.answers[w]?.cbk || GLOSSARY[w].cbk } : { status: s };
  save(); render();
  if (s === 'fix') list.querySelector(`[data-w="${CSS.escape(w)}"] [data-fix]`)?.select();
});
list.addEventListener('input', (e) => {
  if (!e.target.matches('[data-fix]')) return;
  const w = e.target.closest('[data-w]').dataset.w;
  state.answers[w] = { status: 'fix', cbk: e.target.value.trim() };
  save(); output();
  e.target.closest('[data-w]').querySelector('.cbk b').textContent = e.target.value;
});
document.getElementById('add').addEventListener('submit', (e) => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  state.added.push({ w: String(d.w).trim(), c: String(d.c).trim() });
  e.target.reset(); save(); render();
});
document.getElementById('copy').addEventListener('click', async () => {
  const msg = document.getElementById('copied');
  try { await navigator.clipboard.writeText(results()); msg.textContent = 'Copied! Paste it in a message to the team.'; } catch {
    document.querySelector('details').open = true; document.getElementById('out').select();
    msg.textContent = 'Could not copy automatically. The text is selected below, so copy it by hand.';
  }
});

render();
