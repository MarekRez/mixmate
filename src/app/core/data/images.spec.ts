import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

import cocktailsJson from '../../../assets/data/cocktails.json';
import { Cocktail } from '../models/cocktail';

// The images are downloaded files, so these tests check what a type system cannot:
// the file exists, it is really a JPEG (not a saved error page), it is small enough
// for the app, and its source is recorded.
const cocktails = cocktailsJson as Cocktail[];

const MAX_IMAGE_BYTES = 500 * 1024;
const MIN_IMAGE_BYTES = 5 * 1024;
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];

const fileOf = (cocktail: Cocktail) => resolve(process.cwd(), 'src', cocktail.image);

const IMAGE_DIR = resolve(process.cwd(), 'src', 'assets', 'images', 'cocktails');
const sourcesText = () => readFileSync(resolve(process.cwd(), 'docs', 'DATA_SOURCES.md'), 'utf8');

/** The table rows (cells without the outer pipes) under the "## <heading>" of DATA_SOURCES.md. */
function tableRows(heading: string): string[][] {
  const section = sourcesText()
    .split(/^## /m)
    .find((part) => part.startsWith(heading));

  return (section ?? '')
    .split('\n')
    .filter((line) => line.startsWith('|') && !/^\|[\s|-]+\|$/.test(line))
    .map((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()));
}

function cocktailsWhere(isBad: (cocktail: Cocktail) => boolean): string[] {
  return cocktails.filter(isBad).map((cocktail) => cocktail.id);
}

describe('cocktail images', () => {
  it('has an image file for every cocktail', () => {
    expect(cocktailsWhere((c) => !existsSync(fileOf(c)))).toEqual([]);
  });

  it('only contains real JPEG files', () => {
    const notJpeg = (c: Cocktail) => {
      const header = readFileSync(fileOf(c)).subarray(0, 3);
      return !JPEG_SIGNATURE.every((byte, index) => header[index] === byte);
    };

    expect(cocktailsWhere((c) => existsSync(fileOf(c)) && notJpeg(c))).toEqual([]);
  });

  it('keeps every image between 5 KB and 500 KB', () => {
    const badSize = (c: Cocktail) => {
      const size = statSync(fileOf(c)).size;
      return size < MIN_IMAGE_BYTES || size > MAX_IMAGE_BYTES;
    };

    expect(cocktailsWhere((c) => existsSync(fileOf(c)) && badSize(c))).toEqual([]);
  });

  it('records the source of every image in docs/DATA_SOURCES.md', () => {
    const sources = readFileSync(resolve(process.cwd(), 'docs', 'DATA_SOURCES.md'), 'utf8');

    expect(cocktailsWhere((c) => !sources.includes(`${c.id}.jpg`))).toEqual([]);
  });

  it('does not use the same image file for two cocktails', () => {
    const present = cocktails.filter((c) => existsSync(fileOf(c)));
    const contents = present.map((c) => readFileSync(fileOf(c)).toString('base64'));
    const duplicates = present.filter((_, index) => contents.indexOf(contents[index]) !== index);

    expect(duplicates.map((c) => c.id)).toEqual([]);
  });

  it('has no image file in the folder that no cocktail uses', () => {
    const used = new Set(cocktails.map((c) => `${c.id}.jpg`));

    expect(readdirSync(IMAGE_DIR).filter((file) => !used.has(file))).toEqual([]);
  });

  it('lists in DATA_SOURCES.md only image files that exist', () => {
    const listed = [...sourcesText().matchAll(/`([a-z0-9-]+\.jpg)`/g)].map((match) => match[1]);

    expect(listed.filter((file) => !existsSync(resolve(IMAGE_DIR, file)))).toEqual([]);
  });

  it('gives every image a table row with its Commons file page, author and licence', () => {
    const rows = tableRows('Cocktail images');
    const complete = (c: Cocktail) =>
      rows.some(
        ([name, file, page, author, licence]) =>
          name === c.name &&
          file === `\`${c.id}.jpg\`` &&
          page?.includes('https://commons.wikimedia.org/wiki/File:') &&
          !!author &&
          !!licence,
      );

    expect(cocktailsWhere((c) => !complete(c))).toEqual([]);
  });

  it('records the origin, the recipe source and the check status of every recipe', () => {
    const rows = tableRows('Recipes and ingredients');
    const complete = (c: Cocktail) =>
      rows.some(
        ([name, origin, source, status]) =>
          name === c.name && !!origin && !!source && (status === 'checked' || status === 'from memory'),
      );

    expect(cocktailsWhere((c) => !complete(c))).toEqual([]);
  });

  it('has no row in either table of DATA_SOURCES.md for a cocktail that is not in the catalogue', () => {
    // Step 14 removed cocktails, and their rows must go with them.
    const names = new Set(cocktails.map((c) => c.name));
    const stale = (heading: string) => tableRows(heading).filter(([name]) => name !== 'Cocktail' && !names.has(name)).map(([name]) => name);

    expect(stale('Recipes and ingredients')).toEqual([]);
    expect(stale('Cocktail images')).toEqual([]);
  });

  it("says that the Espresso Martini is the author's variant of the IBA recipe", () => {
    // Step 14: the recipe follows the author's taste, and the sources file must say how it differs from the IBA.
    const row = tableRows('Recipes and ingredients').find(([name]) => name === 'Espresso Martini');
    const source = row?.[2] ?? '';

    expect(source).toContain("author's variant");
    expect(source).toContain('iba-world.com/iba-cocktail/espresso-martini');
    expect(source).toContain('Kahlúa');
    expect(source).toContain('vanilla syrup');
    expect(source).toContain('coffee bitters');
  });
});
