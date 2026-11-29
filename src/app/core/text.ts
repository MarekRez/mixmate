/** Lower case without accents and surrounding whitespace, so that "pina" finds "Piña" and "kahlua" finds "Kahlúa". */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}
