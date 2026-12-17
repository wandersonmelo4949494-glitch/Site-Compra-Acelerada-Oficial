import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { noticeHighlights } from '../src/lib/noticeHighlights';

test('only the paired phrase is highlighted, with no visible delimiters', () => {
  assert.deepEqual(noticeHighlights('CHEGOU *NOVA HONDA XRE 190* - CONFIRA AS NOVIDADES!'), [
    { text: 'CHEGOU ', highlighted: false },
    { text: 'NOVA HONDA XRE 190', highlighted: true },
    { text: ' - CONFIRA AS NOVIDADES!', highlighted: false },
  ]);
});
test('multiple highlights preserve spaces, punctuation and accents', () => {
  const original = '*NOVIDADE!*  Confira *OFERTA ESPECIAL* — atenção!';
  const segments = noticeHighlights(original);
  assert.deepEqual(segments.filter(s => s.highlighted).map(s => s.text), ['NOVIDADE!', 'OFERTA ESPECIAL']);
  assert.equal(segments.map(s => s.text).join(''), 'NOVIDADE!  Confira OFERTA ESPECIAL — atenção!');
  assert.equal(original, '*NOVIDADE!*  Confira *OFERTA ESPECIAL* — atenção!');
});
test('plain messages and unmatched delimiters remain intact', () => {
  for (const text of ['ATENÇÃO às novidades!', 'Oferta *sem fechamento', '<img src=x onerror=alert(1)>']) {
    assert.deepEqual(noticeHighlights(text), [{ text, highlighted: false }]);
  }
});