import { readFileSync } from 'node:fs';

// `npm run preview` serves the same security headers as production, so a CSP mistake shows up locally
const rules = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url))).headers[0].headers;
export default {
  build: { chunkSizeWarningLimit: 700 },
  preview: { headers: Object.fromEntries(rules.filter((h) => h.key !== 'Strict-Transport-Security').map((h) => [h.key, h.value])) },
};
