import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { audioChallenge, visualChallenge } from '../challenges.mjs';
import key from '../email-key.mjs';

export const config = {
  path: '/api/email-check',
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};

const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' };
const sign = value => createHmac('sha256', key).update(value).digest('hex');

export function issueChallenge({ answer, media }) {
  const expires = Date.now() + 5 * 60 * 1000;
  const payload = `${expires}.${randomBytes(16).toString('hex')}`;
  const signature = sign(`${payload}.${answer}`);
  return { ...media, token: `${payload}.${signature}` };
}

export default async function emailCheck(request) {
  if (request.method === 'GET') {
    const audio = new URL(request.url).searchParams.get('mode') === 'audio';
    const challenge = audio ? audioChallenge() : visualChallenge();
    return Response.json(issueChallenge(challenge), { headers });
  }

  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, POST' } });
  }

  const data = await request.json().catch(() => null);
  const match = typeof data?.token === 'string' &&
    /^(\d{13})\.([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(data.token);
  if (!match) return new Response(null, { status: 400, headers });

  const [, expires, nonce, signature] = match;
  if (Number(expires) <= Date.now()) {
    return new Response(null, { status: 410, headers });
  }
  if (typeof data.answer !== 'string' || !/^[0-9,]{1,37}$/.test(data.answer)) {
    return new Response(null, { status: 400, headers });
  }
  const expected = sign(`${expires}.${nonce}.${data.answer}`);
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    return new Response(null, { status: 422, headers });
  }

  const mailbox = 'j.andreu-perez';
  return Response.json({ email: `${mailbox}@essex.ac.uk` }, { headers });
}
