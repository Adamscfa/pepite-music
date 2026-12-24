export const MAX_ARTISTS = 10;

// Les identifiants d'artistes reçus dans l'adresse (« 12,34 ») ou le formulaire.
export function parseArtists(value: string | string[] | undefined): number[] {
  const ids = String(value ?? "")
    .split(",")
    .map(Number)
    .filter((n) => Number.isSafeInteger(n) && n > 0);
  return [...new Set(ids)].slice(0, MAX_ARTISTS);
}
