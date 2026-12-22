import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync } from 'node:fs';
import { audioChallenge, visualChallenge } from '../netlify/challenges.mjs';

if (!existsSync('netlify/email-key.mjs')) await import('../scripts/prepare-email-check.mjs');
const { default: emailCheck, issueChallenge } = await import('../netlify/functions/email-check.mjs');
const url = 'http://localhost/api/email-check';
const submit = (token, answer) => emailCheck(new Request(url, {
  method: 'POST', body: JSON.stringify({ token, answer }),
}));

test('the visual challenge supplies a sample and 16 images, with no email or solution field', async () => {
  const response = await emailCheck(new Request(url));
  assert.match(response.headers.get('Cache-Control'), /no-store/);
  const data = await response.json();
  assert.deepEqual(Object.keys(data).sort(), ['sample', 'tiles', 'token']);
  assert.equal(data.tiles.length, 16);
  for (const image of [data.sample, ...data.tiles]) assert.match(image, /^data:image\/png;base64,/);
});

test('the audio alternative supplies a six-second recording', async () => {
  const data = await (await emailCheck(new Request(`${url}?mode=audio`))).json();
  assert.deepEqual(Object.keys(data).sort(), ['audio', 'token']);
  const wav = Buffer.from(data.audio.split(',')[1], 'base64');
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.readUInt32LE(40), wav.readUInt32LE(28) * 6);
});

for (const generate of [visualChallenge, audioChallenge]) {
  test(`${generate.name} requires the correct answer and expires after five minutes`, async t => {
    const challenge = generate();
    const { token } = issueChallenge(challenge);
    const wrong = await submit(token, '0');
    assert.equal(wrong.status, 422);
    assert.equal(await wrong.text(), '');
    const correct = await submit(token, challenge.answer);
    assert.equal(correct.status, 200);
    assert.match((await correct.json()).email, /@essex\.ac\.uk$/);
    const later = Date.now() + 301000;
    t.mock.method(Date, 'now', () => later);
    const expired = await submit(token, challenge.answer);
    assert.equal(expired.status, 410);
    assert.equal(await expired.text(), '');
  });
}
