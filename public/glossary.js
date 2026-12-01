// Chavacano (Zamboangueño) bridge words for passage vocabulary.
// Key = the word as it appears in a passage (lowercase, no punctuation).
// `cbk` = Chavacano meaning. `verified` = checked by a native Chavacano speaker.
//
// SAFETY RULE: the teacher app only ever shows entries with `verified: true` (see bridgeWord()).
// Unverified entries are candidates; they appear only on verify.html for the speaker to check.
//
// Round 1 checked by Radimiyer (native speaker): 20 words verified, "lambat" and "masipag"
// removed (no good Chavacano equivalent). Round 2: all 29 verified (4 corrected by the speaker;
// 'ipinagbibili' re-confirmed by the speaker as 'ta vende').
export const GLOSSARY = {
  // ---- Filipino passage: verified ----
  bangka: { cbk: 'baroto', verified: true },
  dalampasigan: { cbk: 'orilla del mar / playa', verified: true },
  dagat: { cbk: 'mar', verified: true },
  isda: { cbk: 'peskaw', verified: true },
  apong: { cbk: 'nieta / apo', verified: true },
  palanggana: { cbk: 'palangana', verified: true },
  palengke: { cbk: 'mercado', verified: true },
  pangingisda: { cbk: 'pesca', verified: true },
  umaga: { cbk: 'aga', verified: true },
  hapon: { cbk: 'tarde', verified: true },
  // ---- English passage: verified ----
  sea: { cbk: 'mar', verified: true },
  sails: { cbk: 'vela', verified: true },
  butterflies: { cbk: 'mariposa', verified: true },
  wind: { cbk: 'viento', verified: true },
  wave: { cbk: 'ola', verified: true },
  shore: { cbk: 'orilla / playa', verified: true },
  brave: { cbk: 'valiente', verified: true },
  brother: { cbk: 'hermano', verified: true },
  father: { cbk: 'tata', verified: true },
  strong: { cbk: 'fuerte', verified: true },

  // ---- Round 2: Filipino passage (checked by Radimiyer) ----
  lolo: { cbk: 'lolo / abuelo', verified: true },
  gumigising: { cbk: 'ta levanta', verified: true },
  maliit: { cbk: 'diutay', verified: true },
  mainit: { cbk: 'caliente', verified: true },
  araw: { cbk: 'sol', verified: true },
  tumitigil: { cbk: 'ta para', verified: true },
  puno: { cbk: 'lleno', verified: true },
  masayang: { cbk: 'alegre', verified: true },
  tinutulungan: { cbk: 'ta ayuda', verified: true },
  malaking: { cbk: 'grande', verified: true },
  ipinagbibili: { cbk: 'ta vende', verified: true },
  perang: { cbk: 'cen', verified: true },
  pagkain: { cbk: 'comida', verified: true },
  'pag-aaral': { cbk: 'estudiya', verified: true },
  // ---- Round 2: English passage (checked by Radimiyer) ----
  year: { cbk: 'año', verified: true },
  people: { cbk: 'hente', verified: true },
  watch: { cbk: 'mira', verified: true },
  race: { cbk: 'carrera', verified: true },
  red: { cbk: 'colorao', verified: true },
  yellow: { cbk: 'amarillo', verified: true },
  green: { cbk: 'verde', verified: true },
  blue: { cbk: 'azul', verified: true },
  big: { cbk: 'grande', verified: true },
  water: { cbk: 'agua', verified: true },
  boats: { cbk: 'baroto', verified: true },
  fast: { cbk: 'kore', verified: true },
  sail: { cbk: 'vela', verified: true },
  won: { cbk: 'gana', verified: true },
  shouted: { cbk: 'grita', verified: true },
};

/** The only way the teacher app reads the glossary: verified entries only, else null. */
export function bridgeWord(normalizedWord) {
  const g = Object.prototype.hasOwnProperty.call(GLOSSARY, normalizedWord) ? GLOSSARY[normalizedWord] : null;
  return g && g.verified === true ? g : null;
}

export const VERIFIED_COUNT = Object.values(GLOSSARY).filter((g) => g.verified === true).length;
