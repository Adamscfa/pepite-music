import type { CountryChart } from "./deezer";

// Deezer publie plusieurs tops par pays : l'habituel, tenu à jour, et un par année
// (« Top Belgique 2026 »). Les menus et les tendances ne gardent que ce qui est actuel.

// L'année d'un top annuel (« Top Belgique 2026 » → 2026) ; null pour le top habituel.
export function chartYear(chart: CountryChart | null): number | null {
  const year = chart?.title.match(/\s(20\d{2})$/)?.[1];
  return year ? Number(year) : null;
}

// Le top habituel de chaque pays et celui de l'année en cours, une seule fois chacun.
// Les listes qui ne sont pas des tops de pays (« Top SongCatcher ») n'ont pas de code.
export function currentCountryCharts(charts: CountryChart[]): CountryChart[] {
  const thisYear = new Date().getFullYear();
  const seen = new Set<string>();
  return charts.filter((c) => {
    if (!c.code) return false;
    const year = chartYear(c);
    if (year && year !== thisYear) return false;
    const key = `${c.code}-${year ?? ""}`;
    return seen.has(key) ? false : Boolean(seen.add(key));
  });
}

// Le top habituel d'un pays (CI, SN, FR…), s'il existe.
export function usualCountryChart(code: string, charts: CountryChart[]): CountryChart | null {
  return charts.find((c) => c.code === code.toUpperCase() && !chartYear(c)) ?? null;
}

// Le top demandé par son numéro. Un top d'une année passée (ancien lien, ancien choix
// retenu) mène au top habituel du même pays.
export function findCurrentChart(id: string | number | undefined, charts: CountryChart[]): CountryChart | null {
  const asked = charts.find((c) => String(c.id) === String(id));
  if (!asked?.code) return null;
  return currentCountryCharts(charts).find((c) => c.id === asked.id) ?? usualCountryChart(asked.code, charts);
}
