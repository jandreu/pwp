import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import key from '../email-key.mjs';

const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' };
const sign = value => createHmac('sha256', key).update(value).digest('hex');

export default async function emailCheck(request) {
  if (request.method === 'GET') {
    const a = randomInt(2, 13);
    const b = randomInt(2, 10);
    const expires = Date.now() + 5 * 60 * 1000;
    const question = `${a} plus ${b}`;
    const payload = `${expires}.${a}.${b}`;
    return Response.json({ question, token: `${payload}.${sign(payload)}` }, { headers });
  }

  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, POST' } });
  }

  const data = await request.json().catch(() => null);
  const match = typeof data?.token === 'string' &&
    /^(\d{13})\.(\d{1,2})\.(\d)\.([a-f0-9]{64})$/.exec(data.token);
  if (!match) return new Response(null, { status: 400, headers });

  const [, expires, a, b, signature] = match;
  const expected = sign(`${expires}.${a}.${b}`);
  if (Number(expires) <= Date.now() || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    return new Response(null, { status: 410, headers });
  }
  if (typeof data.answer !== 'string' || !/^\d{1,2}$/.test(data.answer) ||
      Number(data.answer) !== Number(a) + Number(b)) {
    return new Response(null, { status: 422, headers });
  }

  const mailbox = 'j.andreu-perez';
  return Response.json({ email: `${mailbox}@essex.ac.uk` }, { headers });
}
