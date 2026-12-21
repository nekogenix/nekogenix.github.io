import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inlineParts, inlineText } from '../src/lib/inline.ts';
import { repository } from '../src/data/site.ts';

test('installation links let players choose a release and keep search text plain', () => {
  const step = 'Move [Nekogenix](nekogenix) into **mods**.';
  assert.equal(inlineText(step), 'Move Nekogenix into mods.');
  assert.deepEqual(inlineParts(step)[3], { text: 'mods', strong: true });
  assert.equal(inlineParts(step)[1].target, `${repository}/releases`);
  assert.equal(
    inlineParts('[Installer](neoforge)')[0].target,
    'https://neoforged.net/',
  );
});

test('inline links preserve prose, translated labels and section targets', () => {
  const value =
    'Use [ін’єкцію](wiki/laboratory#pneumatic), then [settings](wiki/settings).';
  assert.deepEqual(inlineParts(value), [
    { text: 'Use ' },
    { text: 'ін’єкцію', target: 'wiki/laboratory#pneumatic' },
    { text: ', then ' },
    { text: 'settings', target: 'wiki/settings' },
    { text: '.' },
  ]);
  assert.equal(inlineText(value), 'Use ін’єкцію, then settings.');
});

test('unsupported links and markup stay literal, while HTTPS references are supported', () => {
  const literal =
    '<b>text</b> [unsafe](javascript:alert) [broken](wiki/not_a_slug)';
  assert.deepEqual(inlineParts(literal), [{ text: literal }]);
  assert.deepEqual(
    inlineParts('[GitHub](https://github.com/nekogenix/nekogenix-mod)'),
    [{ text: 'GitHub', target: 'https://github.com/nekogenix/nekogenix-mod' }],
  );
  assert.equal(inlineText('plain text'), 'plain text');
});
