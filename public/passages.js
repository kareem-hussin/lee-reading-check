// Original practice passages written for this app (NOT official Phil-IRI passages).
// Teachers add the official Phil-IRI passages through "Add a passage" in the app.
export const PASSAGES = [
  {
    id: 'fil-g3-bangka',
    title: 'Ang Bangka ni Lolo Ben',
    language: 'Filipino',
    grade: 3,
    text: `Tuwing umaga, maagang gumigising si Lolo Ben. Pumupunta siya sa dalampasigan dala ang kanyang lambat. Sumasakay siya sa maliit niyang bangka at pumapalaot sa dagat ng Zamboanga. Masipag si Lolo Ben. Kahit mainit ang araw, hindi siya tumitigil sa pangingisda. Pagbalik niya sa hapon, puno ng isda ang kanyang bangka. Masayang sinasalubong siya ng kanyang apong si Nena. Tinutulungan ni Nena si Lolo na ilagay ang mga isda sa malaking palanggana. Ipinagbibili nila ang mga isda sa palengke. Ang perang kinikita nila ay ginagamit sa pagkain at sa pag-aaral ni Nena.`,
    questions: [
      { q: 'Sino ang pumapalaot sa dagat tuwing umaga?', a: 'Si Lolo Ben', kind: 'Literal' },
      { q: 'Ano ang dala ni Lolo Ben sa dalampasigan?', a: 'Lambat', kind: 'Literal' },
      { q: 'Saan nila ipinagbibili ang mga isda?', a: 'Sa palengke', kind: 'Literal' },
      { q: 'Paano mo ilalarawan si Lolo Ben?', a: 'Masipag / hindi tumitigil kahit mainit', kind: 'Inferential' },
      { q: 'Bakit mahalaga ang pangingisda sa pamilya nila?', a: 'Dito galing ang pambili ng pagkain at pang-aral ni Nena', kind: 'Inferential' },
      { q: 'Kung ikaw si Nena, paano ka makatutulong kay Lolo?', a: 'Tanggapin ang makatwirang sagot', kind: 'Critical' },
    ],
  },
  {
    id: 'eng-g3-vinta',
    title: 'The Vinta Race',
    language: 'English',
    grade: 3,
    text: `Every year, the people of Zamboanga watch the vinta race at the sea. Mia and her brother Jun went with their father to see it. The sails of the vintas were red, yellow, green, and blue. "They look like big butterflies on the water!" said Mia. The wind was strong, and the boats moved fast. A vinta with a yellow sail was in front. Then a big wave came. The yellow vinta slowed down, and a blue vinta passed it. The people on the shore clapped and cheered. "The blue one won!" shouted Jun. Mia smiled. "All of them were brave," she said.`,
    questions: [
      { q: 'What did the people watch at the sea?', a: 'The vinta race', kind: 'Literal' },
      { q: 'Who went with Mia and Jun?', a: 'Their father', kind: 'Literal' },
      { q: 'What did Mia say the vintas looked like?', a: 'Big butterflies on the water', kind: 'Literal' },
      { q: 'Why did the yellow vinta slow down?', a: 'A big wave came', kind: 'Inferential' },
      { q: 'Which vinta won the race?', a: 'The blue vinta', kind: 'Literal' },
      { q: 'What did Mia mean when she said "All of them were brave"?', a: 'Accept a reasonable answer', kind: 'Critical' },
    ],
  },
];
