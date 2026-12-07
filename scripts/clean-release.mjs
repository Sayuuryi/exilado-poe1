// Empties release/ before a new build, so the folder only keeps the latest installer and portable
// (older versions stay on the GitHub releases). A file in use (the portable running) is skipped. Part of npm run dist.
import fs from 'node:fs';
import path from 'node:path';

const dir = path.resolve(import.meta.dirname, '..', 'release');
const kept = [];
for (const name of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
  try {
    fs.rmSync(path.join(dir, name), { recursive: true, force: true });
  } catch {
    kept.push(name);
  }
}
console.log(kept.length ? `release/ limpa, menos o que está em uso: ${kept.join(', ')}` : 'release/ limpa');
