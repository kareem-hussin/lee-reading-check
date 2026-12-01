import { MISCUE_TYPES, LEVELS, tokenize, normalizeWord, scoreTest } from './scoring.js';
import { PASSAGES } from './passages.js';
import { bridgeWord, VERIFIED_COUNT } from './glossary.js';
import { MASCOT } from './mascot.js';

// ---------- storage (stays on the teacher's phone; works offline) ----------
const KEY = 'lee.v1';
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.pupils) && Array.isArray(s.results)) {
      s.passages = Array.isArray(s.passages) ? s.passages : [];
      return s;
    }
  } catch { /* fall through */ }
  return { pupils: [], results: [], passages: [] };
}
let store = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private mode: keep in memory */ }
}
const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36);

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const allPassages = () => [...PASSAGES, ...store.passages];
const passageById = (id) => allPassages().find((p) => p.id === id);
const pupilById = (id) => store.pupils.find((p) => p.id === id);
const typeLabel = (id) => (id === 'insertion' ? 'Added a word' : MISCUE_TYPES.find((t) => t.id === id)?.label || id);
const gloss = (w) => bridgeWord(normalizeWord(w));
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const pill = (l) => (l ? `<span class="pill lv-${l}">${l}</span>` : '<span class="pill none">Not tested</span>');
const initials = (name) => String(name).trim().split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toUpperCase();
const firstName = (name) => String(name).trim().split(/\s+/)[0];

function latestResult(pupilId) {
  return store.results.filter((r) => r.pupilId === pupilId).sort((a, b) => b.date - a.date)[0];
}
function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Magandang umaga' : h < 18 ? 'Magandang hapon' : 'Magandang gabi';
}

// ---------- view state ----------
let view = { name: 'class' };
let test = null; // the test in progress
let timer = null;

const app = document.getElementById('app');
const screen = document.getElementById('screen');
const phone = document.querySelector('.phone');
document.querySelectorAll('[data-mascot]').forEach((el) => { el.innerHTML = MASCOT; });

const CAPTIONS = {
  class: ['01', 'Your class, at a glance', 'Who can read on their own, who needs help, and who still needs testing.'],
  setup: ['02', 'A confident start', 'Pick a pupil and a passage. The Chavacano bridge words are ready before you begin.'],
  reading: ['03', 'Every word counts', 'Tap a word the pupil gets wrong and choose what happened. The timer runs while they read.'],
  questions: ['04', 'Go beyond the words', 'Ask the questions aloud. Literal, inferential and critical questions, the same as Phil-IRI.'],
  result: ['05', 'Small steps. Real progress.', 'Phil-IRI levels are worked out at once, with Chavacano bridge words for the words the pupil missed.'],
  bridge: ['06', 'A bridge, not a barrier', 'Most pupils here think in Chavacano. When a child swaps in a Chavacano word, they usually know the meaning. Lee starts from the word they already know. Every Chavacano word is checked by a native speaker.'],
  passage: ['07', 'Bring your own passages', 'Type in the official Phil-IRI passages your school uses.'],
  pupil: ['01', 'Every reader has a story', 'Each pupil\'s test history in one place.'],
};

/**
 * HTML for the Chavacano of a heard word. A speaker-checked word shows as "→ baroto".
 * A word only the teacher wrote down is shown as heard ("said “x”"), never as a checked translation.
 */
function chavHtml(word, saidList) {
  const g = bridgeWord(word);
  if (g) return ` <span class="arrow">→</span> <b class="cw">${esc(g.cbk)}</b>`;
  const said = [...saidList].filter(Boolean);
  return said.length ? ` <span class="muted">said “${said.map(esc).join('”, “')}”</span>` : '';
}

// ---------- Chavacano bridge ----------
function renderBridge() {
  const heard = heardInClass();
  const ps = allPassages();
  const sel = view.passageId && passageById(view.passageId) ? view.passageId : ps[0].id;
  view.passageId = sel;
  const words = [...new Set(tokenize(passageById(sel).text).map(normalizeWord))].filter((w) => bridgeWord(w));
  return `
    <div class="pad">
      <div class="top"><h1>Chavacano bridge</h1></div>
      <div class="verified-badge">✓ ${VERIFIED_COUNT} words checked by a native Chavacano speaker</div>
      <div class="card blue">
        <h3>A bridge, not a barrier</h3>
        <div class="small">Most pupils here speak Chavacano at home. When a child reads <b>bangka</b> as <b>baroto</b>, they understood the word but didn't decode the Filipino. Lee keeps that apart from a child who couldn't read the word at all. Start from the word they know.</div>
      </div>

      <h2>Heard in your class</h2>
      ${heard.length ? `<div class="card">${heard.map((h) => `
        <div class="heard">
          <div><b class="tw">${esc(h.word)}</b>${chavHtml(h.word, h.said)}
            <div class="muted small">${[...h.pupils].map(esc).join(', ')}</div></div>
          <span class="pill brand">${h.pupils.size} pupil${h.pupils.size > 1 ? 's' : ''}</span>
        </div>`).join('')}</div>
        <p class="muted small">Teach the words at the top first: more pupils mixed them up.</p>`
        : '<div class="card muted small">No Chavacano swaps recorded yet. During a test, tap the word and choose <b>Said it in Chavacano</b>.</div>'}

      <div class="row-between"><h2>Word cards</h2><button class="link" data-action="print-cards">🖨 Print cards</button></div>
      <div class="chips-row">${ps.map((p) => `<button class="chip-btn ${p.id === sel ? 'on' : ''}" data-action="bridge-passage" data-id="${p.id}">${esc(p.title)}</button>`).join('')}</div>
      ${words.length ? `<div class="cards" id="word-cards">${words.map((w) => `
        <div class="wcard"><div class="tw">${esc(w)}</div><div class="lbl">Chavacano</div><div class="cw">${esc(bridgeWord(w).cbk)}</div></div>`).join('')}</div>`
        : '<div class="card muted small">No checked Chavacano words for this passage yet.</div>'}
      <p class="muted small">Only words a native Chavacano speaker has checked appear in Lee. Bridge words help with meaning. They don't change the Phil-IRI score.</p>
    </div>`;
}

/** Chavacano swaps across the class: one row per passage word, with who said it and what they said. */
function heardInClass() {
  const map = new Map();
  for (const r of store.results) {
    const name = pupilById(r.pupilId)?.name;
    if (!name) continue;
    for (const m of r.missedWords || []) {
      if (m.type !== 'chavacano') continue;
      const row = map.get(m.word) || { word: m.word, pupils: new Set(), said: new Set() };
      row.pupils.add(name);
      if (m.said) row.said.add(m.said);
      map.set(m.word, row);
    }
  }
  return [...map.values()].sort((a, b) => b.pupils.size - a.pupils.size || a.word.localeCompare(b.word));
}

function go(v) {
  view = v;
  render();
  screen.scrollTop = 0;
}

function render() {
  const views = { class: renderClass, setup: renderSetup, reading: renderReading, questions: renderQuestions, result: renderResult, passage: renderPassageForm, pupil: renderPupil, bridge: renderBridge };
  app.innerHTML = (views[view.name] || renderClass)();
  const tab = { class: 'class', pupil: 'class', result: 'class', setup: 'setup', passage: 'passage', bridge: 'bridge' }[view.name];
  document.querySelectorAll('.tabs [data-nav]').forEach((b) => b.classList.toggle('on', b.dataset.nav === tab));
  phone.classList.toggle('no-tabs', view.name === 'reading' || view.name === 'questions');
  const [n, cap, sub] = CAPTIONS[view.name] || CAPTIONS.class;
  document.getElementById('cap-num').textContent = `${n} / 07`;
  document.getElementById('cap').textContent = cap;
  document.getElementById('cap-sub').textContent = sub;
  app.querySelector('.pp.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}

// ---------- class dashboard ----------
function renderClass() {
  if (!store.pupils.length) {
    return `
      <div class="pad">
        <div class="top"><span class="logo">lee</span></div>
        <div class="empty">
          <div class="mascot">${MASCOT}</div>
          <h1>Mabuhay, Teacher!</h1>
          <p class="muted">Add your pupils, then test each one as they read aloud. Lee works out their Phil-IRI level for you and lists who needs ARAL tutoring.</p>
        </div>
        <div class="card">${addPupilForm()}</div>
        <button class="btn soft block" data-action="demo">Just looking? Load a demo class</button>
      </div>`;
  }
  const rows = store.pupils.map((p) => ({ p, r: latestResult(p.id) }));
  const counts = Object.fromEntries(LEVELS.map((l) => [l, rows.filter((x) => x.r?.score.overall === l).length]));
  const untested = rows.filter((x) => !x.r).length;
  const aral = rows.filter((x) => x.r?.score.overall === 'Frustration');
  const chav = rows.filter((x) => x.r?.score.chavacanoCount > 0);

  return `
    <div class="pad">
      <div class="top"><span class="logo">lee</span>
        <button class="class-pill" data-action="edit-class" title="Change class name">${esc(store.className || 'Set class name')}</button></div>
      <div class="greet">
        <div style="flex:1"><h1>${greeting()},<br>${esc(store.teacher || 'Teacher')}!</h1>
          <p class="muted small" style="margin:6px 0 0">A little reading, a big leap forward.</p></div>
        <div class="mascot">${MASCOT}</div>
      </div>
      <div class="stats">
        ${['Independent', 'Instructional', 'Frustration'].map((l) => `<div class="stat lv-${l}"><b>${counts[l]}</b><span>${l}</span></div>`).join('')}
      </div>
      <div class="meta">${rows.length} pupils total · ${untested} not tested</div>

      <div class="card">
        <h3>Needs ARAL tutoring</h3>
        ${aral.length ? aral.map(({ p }) => `<div class="list-row"><button class="name" data-action="pupil" data-id="${p.id}">${esc(p.name)}</button>${pill('Frustration')}</div>`).join('')
          : '<p class="muted small" style="margin:0">No pupils at Frustration level. 🎉</p>'}
      </div>

      ${chav.length ? `<button class="card blue bridge-cta" data-nav="bridge">
        <span class="chav"><svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/></svg>
          ${chav.length} pupil${chav.length > 1 ? 's' : ''} used Chavacano words while reading<span class="count">→</span></span>
        <span class="heard-mini">${heardInClass().slice(0, 3).map((h) => `<span>${esc(h.word)}${chavHtml(h.word, h.said)}</span>`).join('')}</span>
        <span class="small">They probably know the meaning. Open the Chavacano bridge to see what to teach first.</span>
      </button>` : ''}

      <h2>Your pupils</h2>
      ${rows.map(({ p, r }) => `
        <div class="pupil">
          <div class="avatar">${esc(initials(p.name))}</div>
          <div class="who"><button data-action="pupil" data-id="${p.id}">${esc(p.name)}</button>${pill(r?.score.overall)}</div>
          <button class="btn soft small" data-action="new-test" data-id="${p.id}">Test</button>
        </div>`).join('')}
      <div class="card" style="margin-top:12px">${addPupilForm()}</div>
      <div class="tools">
        <button class="link" data-action="csv">⬇ Export CSV</button>
        <button class="link" data-action="print">🖨 Print</button>
        <button class="link" data-action="edit-teacher">✎ Your name</button>
        <button class="link danger" data-action="reset">Clear data</button>
      </div>
    </div>`;
}

function addPupilForm() {
  return `
    <form class="addrow" data-form="add-pupil" style="margin:0">
      <input name="name" placeholder="Add pupils (comma-separated)" required aria-label="Pupil name">
      <button class="btn small">Add</button>
    </form>`;
}

// ---------- pupil history ----------
function renderPupil() {
  const p = pupilById(view.id);
  if (!p) return renderClass();
  const res = store.results.filter((r) => r.pupilId === p.id).sort((a, b) => b.date - a.date);
  return `
    <div class="pad">
      <div class="top"><button class="back" data-nav="class" aria-label="Back">‹</button><h1>${esc(p.name)}</h1></div>
      ${res.length ? res.map((r) => `
        <button class="card passage-card" data-action="view-result" data-id="${r.id}">
          <div><div class="t" style="font-size:15px">${esc(r.passageTitle)}</div>
          <div class="muted small">${new Date(r.date).toLocaleDateString()} · Word ${r.score.wordReading}% · Comp. ${r.score.comprehension ?? '—'}%</div></div>
          <span style="margin-left:auto">${pill(r.score.overall)}</span>
        </button>`).join('') : '<p class="muted">No tests yet.</p>'}
      <button class="btn block" data-action="new-test" data-id="${p.id}">▶ New test</button>
      <div class="tools"><button class="link danger" data-action="del-pupil" data-id="${p.id}">Remove pupil</button></div>
    </div>`;
}

// ---------- test setup ----------
function renderSetup() {
  const ps = allPassages();
  const sel = view.passageId || ps[0].id;
  const pupilId = view.pupilId || store.pupils.find((p) => !latestResult(p.id))?.id || store.pupils[0]?.id;
  view.pupilId = pupilId;
  view.passageId = sel;
  const passage = passageById(sel);
  const words = [...new Set(tokenize(passage.text).map(normalizeWord))].filter((w) => bridgeWord(w));
  return `
    <div class="pad" style="padding-bottom:110px">
      <div class="top"><button class="back" data-nav="class" aria-label="Back">‹</button><h1>Start a test</h1></div>
      <p class="sub">A few taps, then let their story begin.</p>
      <div class="step">1 &nbsp;Choose a pupil</div>
      ${store.pupils.length ? `<div class="pupil-pick">${store.pupils.map((p) => `
        <button class="pp ${p.id === pupilId ? 'on' : ''}" data-action="pick-pupil" data-id="${p.id}">
          <div class="avatar">${esc(initials(p.name))}</div><span>${esc(firstName(p.name))}${p.id === pupilId ? ' ✓' : ''}</span></button>`).join('')}</div>`
        : '<div class="card amber">Add pupils on the Class tab first.</div>'}
      <div class="step">2 &nbsp;Choose a passage</div>
      ${ps.map((p) => `
        <button class="card passage-card ${p.id === sel ? 'sel' : ''}" data-action="pick-passage" data-id="${p.id}">
          <div><div class="t">${esc(p.title)}</div>
            <div class="muted small">${esc(p.language)} · Grade ${esc(p.grade)} · ${tokenize(p.text).length} words</div>
            ${p.id === sel ? '<span class="pill brand" style="margin-top:6px">Selected ✓</span>' : ''}</div>
          <span class="radio"></span>
        </button>`).join('')}
      <p class="muted small" style="margin:0 0 12px">Sample passages are practice texts. <button class="link" data-nav="passage">Add your official Phil-IRI passage →</button></p>
      ${words.length ? `<details class="card amber bridge" open><summary>Chavacano bridge words</summary>
        <div class="bridge-words">${words.map((w) => `<span>${esc(w)} → ${esc(bridgeWord(w).cbk)}</span>`).join('')}</div>
        <div class="small">✓ Checked by a native Chavacano speaker. These help with meaning and don't count as extra errors.</div></details>` : ''}
      <div class="step">How it works</div>
      <div class="how"><div><b>01</b>Read</div><div><b>02</b>Mark</div><div><b>03</b>Ask</div><div><b>04</b>Reflect</div></div>
    </div>
    <div class="dock"><button class="btn block" data-action="begin" ${store.pupils.length ? '' : 'disabled'}>Begin test →</button></div>`;
}

// ---------- reading (marking miscues) ----------
function renderReading() {
  const t = test;
  const p = passageById(t.passageId);
  const marked = Object.keys(t.marks).length;
  return `
    <div class="pad reading-pad">
      <div class="top"><button class="back" data-action="quit" aria-label="Back">‹</button><h1>${esc(pupilById(t.pupilId)?.name)}</h1></div>
      <p class="sub">${esc(p.title)} · ${esc(p.language)}</p>
      <div class="timer-card">
        <div><div class="lbl">READING TIME</div><div class="timer" id="timer">${fmtTime(elapsed())}</div></div>
        ${t.running ? '<button class="btn white small" data-action="pause">❚❚ Pause</button>'
          : `<button class="btn small" data-action="start">▶ ${t.elapsed ? 'Resume' : 'Start'}</button>`}
      </div>
      <div class="hint">${t.running || t.elapsed ? `Tap a word to mark what you hear. Marked: ${marked}` : 'Press Start when the pupil reads the first word.'}</div>
      <div class="words">${t.tokens.map((w, i) => {
        const m = t.marks[i];
        return `<button class="w ${m ? `m-${m}` : ''} ${t.selected === i ? 'sel' : ''}" data-action="word" data-i="${i}" title="${m ? esc(typeLabel(m)) : ''}">${esc(w)}</button>`;
      }).join('')}</div>
      <div class="ins-pill">
        ${t.insertions ? '<button class="btn soft" data-action="uninsert" aria-label="Remove one added word">−1</button>' : ''}
        <button class="btn soft" data-action="insert">+ Added a word (${t.insertions})</button>
      </div>
    </div>
    ${t.selected != null ? missSheet() : '<div class="dock"><button class="btn block" data-action="done-reading">Done reading → Questions</button></div>'}`;
}

function missSheet() {
  const i = test.selected;
  const w = test.tokens[i];
  const g = gloss(w);
  const cur = test.marks[i];
  return `
    <div class="sheet" role="dialog" aria-label="Mark a reading error">
      <div class="grab"></div>
      <div class="top" style="margin:0"><span class="word-big">${esc(normalizeWord(w))}</span><button class="link" data-action="close-sheet">Close</button></div>
      ${g ? `<div class="cbk">Chavacano: ${esc(g.cbk)}</div>` : ''}
      ${test.askSaid === i ? `
      <form class="said" data-form="said">
        <label>What did they say in Chavacano? <span class="muted">(optional)</span>
          <input name="said" value="${esc(test.said[i] || '')}" placeholder="e.g. the Chavacano word you heard" autocomplete="off"></label>
        <div class="two"><button type="button" class="btn soft" data-action="skip-said">Skip</button><button class="btn">Save</button></div>
      </form>` : ''}
      <div class="muted small">Mark what happened. You can change it.</div>
      <div class="types">
        ${MISCUE_TYPES.map((t) => `<button class="mk m-${t.id} ${cur === t.id ? 'on' : ''}" data-action="mark" data-type="${t.id}">${t.label}</button>`).join('')}
        <button class="mk m-correct full ${!cur ? 'on' : ''}" data-action="mark" data-type="">✓ Read correctly</button>
      </div>
    </div>`;
}

function elapsed() {
  if (!test) return 0;
  return test.elapsed + (test.running ? (Date.now() - test.startedAt) / 1000 : 0);
}
function stopTimer() {
  if (test?.running) { test.elapsed = elapsed(); test.running = false; }
  clearInterval(timer);
}
function parseTime(v) {
  const s = String(v).trim();
  const m = s.match(/^(\d+):(\d{1,2})$/);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

// ---------- comprehension questions ----------
function renderQuestions() {
  const t = test;
  const p = passageById(t.passageId);
  const answered = t.answers.filter((a) => a !== null).length;
  return `
    <div class="pad" style="padding-bottom:110px">
      <div class="top"><button class="back" data-action="back-reading" aria-label="Back to passage">‹</button><h1>Let's check understanding</h1></div>
      <p class="sub">${esc(pupilById(t.pupilId)?.name)} · ${esc(p.title)}</p>
      <div class="small" style="font-weight:900;color:var(--brand)">ANSWERED ${answered} OF ${p.questions.length}</div>
      <div class="qdots">${p.questions.map((_, i) => `<i class="${t.answers[i] !== null ? 'done' : ''}"></i>`).join('')}</div>
      ${p.questions.length ? '' : '<div class="card amber">This passage has no questions, so only word reading is scored.</div>'}
      ${p.questions.map((q, i) => `
        <div class="card ${t.answers[i] === null && i === t.answers.indexOf(null) ? 'sel' : ''}">
          <div class="qhead">${q.kind ? `<span class="kind ${esc(q.kind)}">${esc(q.kind)}</span>` : '<span></span>'}<span class="muted small">${String(i + 1).padStart(2, '0')}</span></div>
          <div class="q">${esc(q.q)}</div>
          <div class="expected">Expected: ${esc(q.a)}</div>
          <div class="yesno">
            <button class="btn ${t.answers[i] === true ? 'ok' : 'ok-soft'}" data-action="ans" data-i="${i}" data-v="1">✓ Correct</button>
            <button class="btn ${t.answers[i] === false ? 'no' : 'no-soft'}" data-action="ans" data-i="${i}" data-v="0">✕ Wrong</button>
          </div>
        </div>`).join('')}
      <div class="timebox">
        <div><div style="font-weight:900">Reading time</div><div class="muted small">Adjust if you paused the timer.</div></div>
        <input id="secs" value="${fmtTime(t.timeOverride ?? t.elapsed)}" inputmode="numeric" aria-label="Reading time in minutes:seconds">
      </div>
    </div>
    <div class="dock"><button class="btn block" data-action="finish">Save and see result →</button></div>`;
}

// ---------- result ----------
function renderResult() {
  const r = store.results.find((x) => x.id === view.id);
  if (!r) return renderClass();
  const s = r.score;
  const missed = r.missedWords || [];
  const missedSet = new Set(missed.map((m) => m.word));
  const chavMissed = missed.filter((m) => m.type === 'chavacano');
  const p = passageById(r.passageId);
  const passageWords = p ? [...new Set(tokenize(p.text).map(normalizeWord))] : [...missedSet];
  const bridge = passageWords.filter((w) => bridgeWord(w)).sort((a, b) => missedSet.has(b) - missedSet.has(a)).slice(0, 6);
  const head = {
    Independent: ['Reading on their own!', 'This pupil can read this level without help. Try a harder passage next time.'],
    Instructional: ['A little progress to celebrate!', 'Can read this level with your help. A good level for classroom reading lessons.'],
    Frustration: ['Let\'s read together more', 'This passage is too hard right now. They are now on the ARAL tutoring list. Retest with an easier passage.'],
  }[s.overall];
  return `
    <div class="pad">
      <div class="top"><button class="back" data-nav="class" aria-label="Back">‹</button><h1>Test complete</h1><span class="saved">SAVED ✓</span></div>
      <div class="center result-head">
        <div class="mascot">${MASCOT}</div>
        <h2>${head[0]}</h2>
        <div class="muted small">${esc(pupilById(r.pupilId)?.name || 'Pupil')} · Grade ${esc(r.grade)} · ${esc(r.passageTitle)}</div>
        <div class="big-pill pill lv-${s.overall}" style="margin-top:12px">${s.overall}</div>
        <p class="small muted" style="margin:10px 8px 0">${head[1]}</p>
      </div>
      <div class="tiles">
        <div class="stat plain"><b>${s.wordReading}%</b><span>Word reading</span></div>
        <div class="stat plain"><b>${s.comprehension ?? '—'}${s.comprehension != null ? '%' : ''}</b><span>Comprehension</span></div>
        <div class="stat plain"><b>${s.wpm ?? '—'}</b><span>words per minute</span></div>
      </div>
      ${missed.length ? `<h2>Words to practise</h2><div>${missed.map((m) => `<span class="chip m-${m.type}" title="${esc(typeLabel(m.type))}">${esc(m.word)}</span>`).join('')}</div>` : '<div class="card" style="text-align:center">No reading errors marked. 🎉</div>'}
      ${s.chavacanoCount ? `<div class="card blue" style="margin-top:10px"><h3>A bridge, not a barrier</h3>
        <div class="small">Said ${s.chavacanoCount} word${s.chavacanoCount > 1 ? 's' : ''} in Chavacano. They probably know the meaning, so teach the ${esc(r.language)} word next to the one they know:</div>
        <div class="heard-mini">${chavMissed.map((m) => `<span>${esc(m.word)}${chavHtml(m.word, [m.said])}</span>`).join('')}</div></div>` : ''}
      ${bridge.length ? `<div class="card bridge-list" style="margin-top:10px"><h3>Build the word bridge</h3>
        ${bridge.map((w) => `<div class="row ${missedSet.has(w) ? 'hit' : ''}"><span>${esc(w)} → ${esc(bridgeWord(w).cbk)}</span>${missedSet.has(w) ? '<span class="pill brand">missed</span>' : ''}</div>`).join('')}
        <div class="muted small" style="margin-top:6px">✓ Checked by a native Chavacano speaker</div></div>` : ''}
      <details class="card more"><summary>Error details and scoring rules</summary>
        <ul class="plain small">${Object.entries(s.breakdown).map(([k, v]) => `<li>${typeLabel(k)}: <b>${v}</b>${k === 'self' ? ' (not counted)' : ''}</li>`).join('') || '<li>None</li>'}
          <li>${s.totalWords - s.miscueCount}/${s.totalWords} words right · ${s.correct}/${s.asked} questions · ${fmtTime(s.seconds)}</li></ul>
        <p class="small muted">Phil-IRI criteria. Word reading: Independent 97–100%, Instructional 90–96%, Frustration 89% and below. Comprehension: Independent 80–100%, Instructional 59–79%, Frustration 58% and below. The overall level is the lower of the two.</p>
      </details>
      <button class="btn block" data-action="next-pupil" data-id="${r.pupilId}">Next pupil →</button>
      <button class="btn soft block" style="margin-top:12px" data-action="new-test" data-id="${r.pupilId}">Test again</button>
    </div>`;
}

// ---------- custom passage ----------
function renderPassageForm() {
  return `
    <div class="pad">
      <div class="top"><h1>Passages</h1></div>
      <p class="sub">Your library of reading passages.</p>
      ${allPassages().map((p) => `
        <div class="card passage-card" style="cursor:default">
          <div><div class="t">${esc(p.title)}</div><div class="muted small">${esc(p.language)} · Grade ${esc(p.grade)} · ${tokenize(p.text).length} words · ${p.questions.length} questions</div></div>
          ${p.id.startsWith('custom-') ? `<button class="link danger" style="margin-left:auto" data-action="del-passage" data-id="${p.id}">Delete</button>` : '<span class="pill none" style="margin-left:auto">Sample</span>'}
        </div>`).join('')}
      <h2>Add a passage</h2>
      <div class="card">
        <form data-form="passage">
          <label>Title <input name="title" required placeholder="e.g. Ang Batang Masipag"></label>
          <div class="two">
            <label>Language <select name="language"><option>Filipino</option><option>English</option><option>Chavacano</option></select></label>
            <label>Grade <input name="grade" type="number" min="1" max="12" value="3" required></label>
          </div>
          <label>Passage text <textarea name="text" rows="6" required></textarea></label>
          <label>Questions <span class="muted small">(one per line: question | answer | Literal/Inferential/Critical)</span>
            <textarea name="questions" rows="5" placeholder="Sino ang bida? | Si Lolo Ben | Literal"></textarea></label>
          <button class="btn block">Save passage</button>
        </form>
      </div>
    </div>`;
}

// ---------- actions ----------
function startTest(pupilId, passageId) {
  const p = passageById(passageId);
  test = { pupilId, passageId, tokens: tokenize(p.text), marks: {}, said: {}, askSaid: null, insertions: 0, elapsed: 0, startedAt: 0, running: false, selected: null, timeOverride: null, answers: p.questions.map(() => null) };
  go({ name: 'reading' });
}

function finishTest() {
  const typed = parseTime(document.getElementById('secs')?.value ?? '');
  const secs = Math.max(0, typed ?? Math.round(test.elapsed));
  const p = passageById(test.passageId);
  const score = scoreTest({ totalWords: test.tokens.length, miscues: Object.values(test.marks), insertions: test.insertions, seconds: secs, answers: test.answers });
  const result = {
    id: uid(), pupilId: test.pupilId, passageId: p.id, passageTitle: p.title, language: p.language, grade: p.grade, date: Date.now(),
    missedWords: Object.entries(test.marks).filter(([, t]) => t !== 'self').map(([i, type]) => (type === 'chavacano' && test.said[i]
      ? { word: normalizeWord(test.tokens[i]), type, said: test.said[i] }
      : { word: normalizeWord(test.tokens[i]), type })),
    score,
  };
  store.results.push(result);
  save();
  test = null;
  go({ name: 'result', id: result.id });
}

function exportCsv() {
  const head = ['Pupil', 'Date', 'Passage', 'Language', 'Grade', 'Word reading %', 'Word level', 'Comprehension %', 'Comprehension level', 'Overall level', 'WPM', 'Miscues', 'Chavacano substitutions', 'ARAL'];
  const lines = store.pupils.map((p) => {
    const r = latestResult(p.id);
    if (!r) return [p.name, '', '', '', '', '', '', '', '', 'Not tested', '', '', '', ''];
    const s = r.score;
    return [p.name, new Date(r.date).toLocaleDateString(), r.passageTitle, r.language, r.grade, s.wordReading, s.wordLevel, s.comprehension ?? '', s.compLevel ?? '', s.overall, s.wpm ?? '', s.miscueCount, s.chavacanoCount, s.overall === 'Frustration' ? 'Yes' : ''];
  });
  const csv = [head, ...lines].map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
  a.download = `phil-iri-${(store.className || 'class').replace(/\W+/g, '-')}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function loadDemo() {
  const names = ['Jessa Dela Cruz', 'Miguel Lim', 'Ana Cruz', 'Jose Ramos', 'Ben Santos', 'Liza Bautista', 'Nina Garcia', 'Carlo Reyes', 'Paolo Fernandez', 'Rica Sali'];
  // [passage index, miscues by type, insertions, seconds, answers correct of 6]
  const plans = [
    [0, { mispronunciation: 1 }, 0, 70, 6], [0, { chavacano: 1, omission: 1, self: 1 }, 1, 90, 4],
    [0, { mispronunciation: 5, chavacano: 3, omission: 2, repetition: 1 }, 1, 160, 3], [1, { mispronunciation: 2, self: 1 }, 0, 85, 5],
    [1, { mispronunciation: 6, omission: 4, substitution: 2 }, 2, 190, 2], [0, {}, 0, 62, 6],
    [1, { self: 2, mispronunciation: 1 }, 0, 80, 5], [0, { chavacano: 4, omission: 3, mispronunciation: 4 }, 1, 175, 3],
    [1, { mispronunciation: 2 }, 0, 75, 6], null,
  ];
  store = { pupils: [], results: [], passages: store.passages, teacher: 'Teacher Maricel', className: 'Grade 3 · Sampaguita' };
  names.forEach((name, n) => {
    const pupil = { id: uid(), name };
    store.pupils.push(pupil);
    const plan = plans[n];
    if (!plan) return;
    const [pi, miscues, ins, secs, right] = plan;
    const p = PASSAGES[pi];
    const tokens = tokenize(p.text);
    const marks = [];
    let idx = 3;
    for (const [type, k] of Object.entries(miscues)) {
      for (let j = 0; j < k; j++) {
        // Chavacano substitutions land on words that have a Chavacano equivalent, like a real pupil would.
        let at = idx % tokens.length;
        if (type === 'chavacano') {
          // Use everyday words a Zamboanga child would naturally say in Chavacano.
          const everyday = ['isda', 'bangka', 'dagat', 'palengke', 'hapon', 'umaga'];
          const unused = (w) => !marks.some((m) => m.word === w);
          const hit = everyday.map((w) => (unused(w) && bridgeWord(w) ? tokens.findIndex((t) => normalizeWord(t) === w) : -1))
            .find((ti) => ti >= 0);
          if (hit !== undefined) at = hit;
        }
        marks.push({ i: at, word: normalizeWord(tokens[at]), type });
        idx += 7;
      }
    }
    const answers = p.questions.map((_, i) => i < right);
    store.results.push({
      id: uid(), pupilId: pupil.id, passageId: p.id, passageTitle: p.title, language: p.language, grade: p.grade, date: Date.now() - n * 3600e3,
      missedWords: marks.filter((m) => m.type !== 'self').map(({ word, type }) => ({ word, type })),
      score: scoreTest({ totalWords: tokens.length, miscues: marks.map((m) => m.type), insertions: ins, seconds: secs, answers }),
    });
  });
  save();
  go({ name: 'class' });
}

function ask(label, current) {
  const v = window.prompt(label, current || '');
  return v == null ? null : v.trim().slice(0, 60);
}

function handleNav(target) {
  if (test && ['reading', 'questions'].includes(view.name)) {
    if (!confirm('Leave this test? The marks will be lost.')) return;
    stopTimer(); test = null;
  }
  go({ name: target });
}

document.addEventListener('click', (e) => {
  const navBtn = e.target.closest('[data-nav]');
  if (navBtn && phone.contains(navBtn)) { handleNav(navBtn.dataset.nav); return; }
  const el = e.target.closest('[data-action]');
  if (!el || !app.contains(el)) return;
  const { action, id } = el.dataset;
  switch (action) {
    case 'demo': loadDemo(); break;
    case 'edit-class': { const v = ask('Class name (e.g. Grade 3 · Sampaguita)', store.className); if (v != null) { store.className = v; save(); render(); } break; }
    case 'edit-teacher': { const v = ask('Your name as it should appear (e.g. Teacher Maricel)', store.teacher); if (v != null) { store.teacher = v; save(); render(); } break; }
    case 'pupil': go({ name: 'pupil', id }); break;
    case 'view-result': go({ name: 'result', id }); break;
    case 'new-test': go({ name: 'setup', pupilId: id }); break;
    case 'pick-pupil': view.pupilId = id; render(); break;
    case 'pick-passage': view.passageId = id; render(); break;
    case 'next-pupil': {
      const i = store.pupils.findIndex((p) => p.id === id);
      const next = store.pupils.slice(i + 1).find((p) => !latestResult(p.id)) || store.pupils[(i + 1) % store.pupils.length];
      go({ name: 'setup', pupilId: next?.id });
      break;
    }
    case 'begin': if (view.pupilId) startTest(view.pupilId, view.passageId); break;
    case 'start': test.running = true; test.startedAt = Date.now(); clearInterval(timer);
      timer = setInterval(() => { const t = document.getElementById('timer'); if (t) t.textContent = fmtTime(elapsed()); }, 250);
      render(); break;
    case 'pause': stopTimer(); render(); break;
    case 'insert': test.insertions++; render(); break;
    case 'uninsert': test.insertions = Math.max(0, test.insertions - 1); render(); break;
    case 'word': { const i = Number(el.dataset.i); test.selected = test.selected === i ? null : i; test.askSaid = null; keepScroll(render); break; }
    case 'close-sheet': test.selected = null; test.askSaid = null; keepScroll(render); break;
    case 'mark': {
      const i = test.selected;
      const type = el.dataset.type;
      if (type) test.marks[i] = type; else delete test.marks[i];
      if (type !== 'chavacano') delete test.said[i];
      // A Chavacano swap on a word with no checked bridge word: ask what the pupil said, so the teacher has it.
      if (type === 'chavacano' && !gloss(test.tokens[i])) { test.askSaid = i; keepScroll(render); setTimeout(() => app.querySelector('[data-form="said"] input')?.focus(), 0); break; }
      test.askSaid = null; test.selected = null; keepScroll(render); break;
    }
    case 'skip-said': test.askSaid = null; test.selected = null; keepScroll(render); break;
    case 'bridge-passage': view.passageId = id; keepScroll(render); break;
    case 'print-cards': document.body.classList.add('print-cards'); window.print(); setTimeout(() => document.body.classList.remove('print-cards'), 500); break;
    case 'quit': handleNav('setup'); break;
    case 'done-reading': stopTimer(); test.selected = null; test.timeOverride = null; go({ name: 'questions' }); break;
    case 'back-reading': rememberTime(); go({ name: 'reading' }); break;
    case 'ans': rememberTime(); test.answers[Number(el.dataset.i)] = el.dataset.v === '1'; keepScroll(render); break;
    case 'finish': finishTest(); break;
    case 'csv': exportCsv(); break;
    case 'print': window.print(); break;
    case 'reset': if (confirm('Delete all pupils and results on this phone? This cannot be undone.')) { store = { pupils: [], results: [], passages: store.passages }; save(); go({ name: 'class' }); } break;
    case 'del-pupil': if (confirm('Remove this pupil and their results?')) { store.pupils = store.pupils.filter((p) => p.id !== id); store.results = store.results.filter((r) => r.pupilId !== id); save(); go({ name: 'class' }); } break;
    case 'del-passage': if (confirm('Delete this passage?')) { store.passages = store.passages.filter((p) => p.id !== id); save(); render(); } break;
    default: break;
  }
});

function rememberTime() {
  const v = parseTime(document.getElementById('secs')?.value ?? '');
  if (test && v != null) test.timeOverride = v;
}
function keepScroll(fn) { const y = screen.scrollTop; fn(); screen.scrollTop = y; }

app.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  const data = Object.fromEntries(new FormData(f));
  if (f.dataset.form === 'said') {
    if (!test || test.askSaid == null) return;
    const said = String(data.said || '').trim().slice(0, 60);
    if (said) test.said[test.askSaid] = said; else delete test.said[test.askSaid];
    test.askSaid = null; test.selected = null; keepScroll(render);
    return;
  }
  if (f.dataset.form === 'add-pupil') {
    const names = String(data.name).split(',').map((s) => s.trim()).filter(Boolean);
    names.forEach((name) => store.pupils.push({ id: uid(), name: name.slice(0, 80) }));
    save(); keepScroll(render);
    app.querySelector('[data-form="add-pupil"] input')?.focus();
  } else if (f.dataset.form === 'passage') {
    const text = String(data.text).trim();
    if (!tokenize(text).length) return;
    const kinds = ['Literal', 'Inferential', 'Critical'];
    const questions = String(data.questions || '').split('\n').map((l) => l.trim()).filter(Boolean)
      .map((l) => {
        const [q, a, k] = l.split('|').map((x) => (x || '').trim());
        return { q, a: a || '—', kind: kinds.find((x) => x.toLowerCase() === (k || '').toLowerCase()) || '' };
      });
    const p = { id: 'custom-' + uid(), title: String(data.title).trim(), language: data.language, grade: Number(data.grade) || 3, text, questions };
    store.passages.push(p);
    save();
    go({ name: 'setup', passageId: p.id });
  }
});

window.addEventListener('beforeunload', (e) => { if (test) { e.preventDefault(); e.returnValue = ''; } });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
render();
