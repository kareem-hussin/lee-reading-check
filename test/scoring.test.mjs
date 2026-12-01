import test from 'node:test';
import assert from 'node:assert/strict';
import {
  scoreTest, wordReadingLevel, comprehensionLevel, overallLevel, tokenize, normalizeWord,
} from '../public/scoring.js';

const miss = (n, type = 'mispronunciation') => Array(n).fill(type);

test('word reading cut-offs at the Phil-IRI boundaries (100-word passage)', () => {
  assert.equal(scoreTest({ totalWords: 100, miscues: miss(0) }).wordLevel, 'Independent');
  assert.equal(scoreTest({ totalWords: 100, miscues: miss(3) }).wordLevel, 'Independent'); // 97%
  assert.equal(scoreTest({ totalWords: 100, miscues: miss(4) }).wordLevel, 'Instructional'); // 96%
  assert.equal(scoreTest({ totalWords: 100, miscues: miss(10) }).wordLevel, 'Instructional'); // 90%
  assert.equal(scoreTest({ totalWords: 100, miscues: miss(11) }).wordLevel, 'Frustration'); // 89%
});

test('comprehension cut-offs', () => {
  assert.equal(comprehensionLevel(80), 'Independent');
  assert.equal(comprehensionLevel(79), 'Instructional');
  assert.equal(comprehensionLevel(59), 'Instructional');
  assert.equal(comprehensionLevel(58), 'Frustration');
  assert.equal(comprehensionLevel(null), null);
});

test('self-corrections are recorded but not deducted', () => {
  const r = scoreTest({ totalWords: 100, miscues: ['self', 'self', 'omission'] });
  assert.equal(r.miscueCount, 1);
  assert.equal(r.selfCorrections, 2);
  assert.equal(r.wordReading, 99);
});

test('insertions count as miscues; Chavacano substitutions are counted and tracked', () => {
  const r = scoreTest({ totalWords: 50, miscues: ['chavacano', 'chavacano'], insertions: 1 });
  assert.equal(r.miscueCount, 3);
  assert.equal(r.chavacanoCount, 2);
  assert.equal(r.wordReading, 94);
});

test('overall profile is the lower of word reading and comprehension', () => {
  assert.equal(overallLevel('Independent', 'Frustration'), 'Frustration');
  assert.equal(overallLevel('Instructional', 'Independent'), 'Instructional');
  assert.equal(overallLevel('Independent', null), 'Independent');
  const r = scoreTest({ totalWords: 100, miscues: [], answers: [true, false, false, false, true] });
  assert.equal(r.comprehension, 40);
  assert.equal(r.overall, 'Frustration');
});

test('unanswered questions (null) are ignored', () => {
  const r = scoreTest({ totalWords: 10, answers: [true, null, true, false, null] });
  assert.equal(r.asked, 3);
  assert.equal(r.comprehension, 66.7);
  assert.equal(r.compLevel, 'Instructional');
});

test('reading rate in words per minute', () => {
  assert.equal(scoreTest({ totalWords: 120, seconds: 90 }).wpm, 80);
  assert.equal(scoreTest({ totalWords: 120, seconds: 0 }).wpm, null);
});

test('score never goes below zero and bad input is rejected', () => {
  assert.equal(scoreTest({ totalWords: 3, miscues: miss(3), insertions: 5 }).wordReading, 0);
  assert.throws(() => scoreTest({ totalWords: 0 }));
  assert.equal(wordReadingLevel(null), null);
});

test('tokenize and normalize', () => {
  assert.deepEqual(tokenize('  Ang  bangka\nni Lolo. '), ['Ang', 'bangka', 'ni', 'Lolo.']);
  assert.equal(normalizeWord('"Bangka,"'), 'bangka');
  assert.equal(normalizeWord('pag-aaral.'), 'pag-aaral');
});
