// Empties release/ before a new build, so the folder only keeps the latest installer and portable
// (older versions stay on the GitHub releases). Usage: part of npm run dist.
import fs from 'node:fs';
import path from 'node:path';

const dir = path.resolve(import.meta.dirname, '..', 'release');
fs.rmSync(dir, { recursive: true, force: true });
console.log('release/ limpa');
