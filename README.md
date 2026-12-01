# Lee: a Chavacano-aware reading check for Zamboanga

**The person:** Teacher Maricel teaches Grade 3 at a public elementary school in Zamboanga City. Most of her 45 pupils speak **Chavacano** at home.

**Her problem:** DepEd requires her to give every pupil the Phil-IRI oral reading test. She does it one child at a time with paper, a stopwatch and a tally sheet. Since RA 12027, her pupils learn to read in Filipino and English rather than their home language. When a child reads *bangka* as **baroto**, a paper tally just records an error. It can't tell her that the child understood the word perfectly in Chavacano and only failed to decode the Filipino. That child needs a completely different kind of help from a child who couldn't read the word at all.

## What Lee does
- **Separates Chavacano swaps from other errors.** "Said it in Chavacano" is its own error type. It still counts as an error, as Phil-IRI requires, but it's tracked separately so the teacher can see when a child understood the meaning.
- **Records what the child said.** If a word has no checked Chavacano equivalent yet, the teacher can type what she heard.
- **Chavacano bridge.** The class page lists every word pupils swapped into Chavacano, with the words more pupils mixed up at the top, plus printable **Filipino/English ↔ Chavacano word cards** for ARAL tutoring.
- **Native-speaker checked.** Teachers only ever see Chavacano words a native speaker has checked. New words go through `/verify.html`, where the speaker marks each one *Tama*, *Fix* or *Remove*. A test (`test/glossary.test.mjs`) makes sure an unchecked word can never reach the teacher.
- **Phil-IRI scoring in seconds:** word reading %, comprehension %, words per minute and level, plus the ARAL tutoring list, CSV export, and offline use with data kept on the teacher's phone.

## Phil-IRI criteria used
| | Independent | Instructional | Frustration |
|---|---|---|---|
| Word reading | 97–100% | 90–96% | ≤ 89% |
| Comprehension | 80–100% | 59–79% | ≤ 58% |

The overall level is the lower of the two. Self-corrections are noted but not counted as errors, and added words are counted.

## Run it
```bash
npm start       # http://localhost:8080
npm test        # scoring + Chavacano glossary safety tests
```

It's deployed on **Google Cloud Run** and built with **Cloud Build**, with the image in **Artifact Registry**. The two sample passages are original texts, not official Phil-IRI passages.
