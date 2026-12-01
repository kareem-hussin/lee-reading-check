import test from 'node:test';
import assert from 'node:assert/strict';
import { GLOSSARY, bridgeWord, VERIFIED_COUNT } from '../public/glossary.js';
import { PASSAGES } from '../public/passages.js';
import { tokenize, normalizeWord } from '../public/scoring.js';

const passageWords = new Set(PASSAGES.flatMap((p) => tokenize(p.text).map(normalizeWord)));

test('every glossary key is already normalized, so lookups can find it', () => {
  for (const k of Object.keys(GLOSSARY)) assert.equal(normalizeWord(k), k, `key "${k}"`);
});

test('every glossary word actually appears in a passage', () => {
  for (const k of Object.keys(GLOSSARY)) assert.ok(passageWords.has(k), `"${k}" is not in any passage`);
});

test('every entry has a Chavacano meaning and an explicit verified flag', () => {
  for (const [k, g] of Object.entries(GLOSSARY)) {
    assert.ok(typeof g.cbk === 'string' && g.cbk.trim(), `"${k}" has no Chavacano`);
    assert.equal(typeof g.verified, 'boolean', `"${k}" verified flag`);
  }
});

test('the app never shows an unverified Chavacano word', () => {
  for (const [k, g] of Object.entries(GLOSSARY)) {
    if (g.verified) assert.equal(bridgeWord(k), g);
    else assert.equal(bridgeWord(k), null, `unverified "${k}" leaked`);
  }
  assert.equal(bridgeWord('notaword'), null);
  assert.equal(bridgeWord('constructor'), null); // no prototype leaks
  assert.equal(bridgeWord('__proto__'), null);
});

test('speaker corrections from round 1 are kept', () => {
  assert.equal(bridgeWord('isda').cbk, 'peskaw');
  assert.equal(bridgeWord('umaga').cbk, 'aga');
  assert.equal(GLOSSARY.lambat, undefined);
  assert.equal(GLOSSARY.masipag, undefined);
  assert.ok(VERIFIED_COUNT >= 20);
});

test('speaker corrections from round 2 are kept, and ipinagbibili was re-confirmed', () => {
  assert.equal(bridgeWord('maliit').cbk, 'diutay');
  assert.equal(bridgeWord('pag-aaral').cbk, 'estudiya');
  assert.equal(bridgeWord('people').cbk, 'hente');
  assert.equal(bridgeWord('fast').cbk, 'kore');
  assert.equal(bridgeWord('ipinagbibili').cbk, 'ta vende');
  assert.equal(VERIFIED_COUNT, 49);
});
