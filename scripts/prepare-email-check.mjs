import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';

// All instances in a deploy must be able to verify the same short-lived questions.
writeFileSync(new URL('../netlify/email-key.mjs', import.meta.url),
  `export default '${randomBytes(32).toString('hex')}';\n`, { mode: 0o600 });
