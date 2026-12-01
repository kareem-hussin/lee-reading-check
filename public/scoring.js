// Phil-IRI oral reading scoring. Pure functions, no DOM — tested in test/scoring.test.mjs.
// Criteria (Phil-IRI 2018 manual):
//   Word reading:  Independent 97–100%, Instructional 90–96%, Frustration 89% and below
//   Comprehension: Independent 80–100%, Instructional 59–79%, Frustration 58% and below
//   Overall reading profile = the lower of the two levels.

export const LEVELS = ['Frustration', 'Instructional', 'Independent'];

// `counts: false` = noted for the teacher but not deducted (Phil-IRI does not count self-corrections).
export const MISCUE_TYPES = [
  { id: 'mispronunciation', label: 'Mispronounced', counts: true },
  { id: 'substitution', label: 'Substituted', counts: true },
  { id: 'chavacano', label: 'Said it in Chavacano', counts: true },
  { id: 'omission', label: 'Skipped', counts: true },
  { id: 'repetition', label: 'Repeated', counts: true },
  { id: 'transposition', label: 'Transposed', counts: true },
  { id: 'reversal', label: 'Reversed', counts: true },
  { id: 'self', label: 'Self-corrected', counts: false },
];

const COUNTS = Object.fromEntries(MISCUE_TYPES.map((t) => [t.id, t.counts]));

export function tokenize(text) {
  return String(text || '').split(/\s+/).filter(Boolean);
}

/** Lowercase and strip surrounding punctuation, for glossary lookup. */
export function normalizeWord(w) {
  return String(w || '').toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
}

export function wordReadingLevel(pct) {
  if (pct == null) return null;
  if (pct >= 97) return 'Independent';
  if (pct >= 90) return 'Instructional';
  return 'Frustration';
}

export function comprehensionLevel(pct) {
  if (pct == null) return null;
  if (pct >= 80) return 'Independent';
  if (pct >= 59) return 'Instructional';
  return 'Frustration';
}

export function overallLevel(a, b) {
  const known = [a, b].filter(Boolean);
  if (!known.length) return null;
  return known.reduce((lo, l) => (LEVELS.indexOf(l) < LEVELS.indexOf(lo) ? l : lo));
}

const round1 = (n) => Math.round(n * 10) / 10;

/**
 * @param {object} t
 * @param {number} t.totalWords   words in the passage
 * @param {string[]} t.miscues    one miscue type id per marked word
 * @param {number} [t.insertions] words the pupil added
 * @param {number} [t.seconds]    reading time
 * @param {(boolean|null)[]} [t.answers] comprehension answers; null = not asked
 */
export function scoreTest({ totalWords, miscues = [], insertions = 0, seconds = 0, answers = [] }) {
  if (!Number.isFinite(totalWords) || totalWords <= 0) throw new Error('Passage has no words');
  const ins = Math.max(0, Math.floor(Number(insertions) || 0));
  const counted = miscues.filter((m) => COUNTS[m]).length;
  const miscueCount = counted + ins;
  const wordReading = round1(Math.max(0, ((totalWords - miscueCount) / totalWords) * 100));

  const asked = answers.filter((a) => a === true || a === false);
  const correct = asked.filter((a) => a === true).length;
  const comprehension = asked.length ? round1((correct / asked.length) * 100) : null;

  const secs = Number(seconds) || 0;
  const wpm = secs > 0 ? Math.round((totalWords / secs) * 60) : null;

  const wordLevel = wordReadingLevel(wordReading);
  const compLevel = comprehensionLevel(comprehension);

  const breakdown = {};
  for (const m of miscues) breakdown[m] = (breakdown[m] || 0) + 1;
  if (ins) breakdown.insertion = ins;

  return {
    totalWords,
    miscueCount,
    selfCorrections: breakdown.self || 0,
    chavacanoCount: breakdown.chavacano || 0,
    breakdown,
    wordReading,
    correct,
    asked: asked.length,
    comprehension,
    seconds: secs,
    wpm,
    wordLevel,
    compLevel,
    overall: overallLevel(wordLevel, compLevel),
  };
}
