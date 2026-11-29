// Builds src/assets/data/credits.json from the image table in docs/DATA_SOURCES.md.
// Run it after a photo was added or changed:  node scripts/build-credits.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const source = readFileSync(new URL('../docs/DATA_SOURCES.md', import.meta.url), 'utf8');
// | Cocktail | `file.jpg` | [Commons title](https://commons.wikimedia.org/wiki/File:...) | Author | Licence |
const row = /^\|\s*(.+?)\s*\|\s*`([a-z0-9-]+\.jpg)`\s*\|\s*\[(.+?)\]\((https?:\/\/\S+?)\)\s*\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*$/;

const credits = [];
for (const line of source.split(/\r?\n/)) {
  const match = row.exec(line);
  if (match) {
    const [, cocktail, file, title, url, author, licence] = match;
    credits.push({ cocktail, file, title, url, author, licence });
  }
}

credits.sort((a, b) => a.cocktail.localeCompare(b.cocktail));
const text = '[\n' + credits.map((credit) => '  ' + JSON.stringify(credit)).join(',\n') + '\n]\n';
writeFileSync(new URL('../src/assets/data/credits.json', import.meta.url), text);
console.log(`${credits.length} credits written`);
