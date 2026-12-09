// Checks for the repair of YouTube's machine translation on creator-uploaded captions (split.js, moveStrayTails):
// pieces that YouTube put at the end of the wrong line are moved to the next one, and nothing else changes.
// Usage: node split-repair.js
'use strict';
const path = require('path');
require(path.join(__dirname, '..', '..', 'extension', 'src', 'split.js'));
const split = globalThis.__dualSubs.split;

// creator captions: one event per line, no per-word times
const json = (lines) => ({ events: lines.map((x, i) => ({ tStartMs: i * 3000, dDurationMs: 2900, segs: [{ utf8: x }] })) });

const cases = [
  ['moves a word when the next line continues (lower case)', 'es',
    ['Yeah.', 'You know, for years I took care of him.'], ['Sí. Como', 'sabes, durante años lo cuidé.'],
    ['Sí.', 'Como sabes, durante años lo cuidé.']],
  ['moves a word when the next line starts with 、', 'ja',
    ['Yeah.', 'You know, for years I took care of him.'], ['うん。 実は', '、私は何年も 彼の面倒を見てきた。'],
    ['うん。', '実は、私は何年も彼の面倒を見てきた。']],
  ['moves a word when the next line is only punctuation', 'zh-Hans',
    ['It is just hard.', 'Yeah.'], ['真的很难过。 是的', '。'],
    ['真的很难过。', '是的。']],
  ['moves an opening ¿ to the next line', 'es',
    ['I love you.', 'Won\'t they?'], ['Te amo. ¿', 'No lo harán?'],
    ['Te amo.', '¿No lo harán?']],
  ['drops an opening ¿ left on the last line', 'es',
    ['I promise.', 'Okay.'], ['Lo prometo.', 'Vale. ¿'],
    ['Lo prometo.', 'Vale.']],
  ['moves a word when the original line has fewer sentences (no visible hint)', 'ko',
    ['He wants to do great big things.', 'Not bad, kid.'], ['그는 큰 일을 하고 싶어합니다. 나쁘지', '않네, 꼬마야.'],
    ['그는 큰 일을 하고 싶어합니다.', '나쁘지 않네, 꼬마야.']],
  ['capitalizes a translation line that starts a new sentence', 'fr',
    ['And what worries me most...', 'I love you, Miles.'], ['Et ce qui m\'inquiète le plus...', 'je t\'aime, Miles.'],
    ['Et ce qui m\'inquiète le plus...', 'Je t\'aime, Miles.']],
  ['keeps lower case when the original line continues a sentence', 'fr',
    ['And he never lets anyone...', 'tell him that he does not belong.'], ['Et il ne laisse personne...', 'lui dire qu\'il n\'a pas sa place.'],
    ['Et il ne laisse personne...', 'lui dire qu\'il n\'a pas sa place.']],
  ['keeps a second sentence the original also has', 'es',
    ['Okay. Let\'s go.', 'Now.'], ['Bien. Vámonos', 'Ahora.'],
    ['Bien. Vámonos', 'Ahora.']],
  ['keeps a decimal number together', 'es',
    ['It weighs 3.5 kg.', 'Fine.'], ['Pesa 3.5 kg', 'Bien.'],
    ['Pesa 3.5 kg', 'Bien.']],
  ['leaves a line alone when the original does not end a sentence', 'es',
    ['And he never lets', 'anyone tell him that.'], ['Y él nunca. Deja', 'que nadie le diga eso.'],
    ['Y él nunca. Deja', 'que nadie le diga eso.']],
  ['does not move a long piece', 'es',
    ['Yeah.', 'you know.'], ['Sí. Como sabes muy bien desde hace muchos años', 'y lo sabes.'],
    ['Sí. Como sabes muy bien desde hace muchos años', 'y lo sabes.']],
];

let fail = 0;
for (const [name, lang, orig, trans, want] of cases) {
  const r = split.build(json(orig), 'en', json(trans), lang);
  const got = r && r.t ? r.t.map((c) => c.content) : null;
  const ok = JSON.stringify(got) === JSON.stringify(want) && split.state.last.driver === 'manual';
  if (!ok) fail++;
  console.log((ok ? 'ok    ' : 'FAIL  ') + name + (ok ? '' : '\n      got  ' + JSON.stringify(got) + '\n      want ' + JSON.stringify(want) + '\n      ' + JSON.stringify(split.state.last)));
}
console.log(fail ? fail + ' failed' : 'all ' + cases.length + ' passed');
process.exitCode = fail ? 1 : 0;
