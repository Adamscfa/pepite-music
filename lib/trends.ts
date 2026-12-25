import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import {
  albumsFromChartTracks,
  artistsFromTracks,
  getCountryCharts,
  getFranceChart,
  getFranceTracks,
  getLocalScene,
  getPlaylistTracks,
  getWorldTopTracks,
  type AlbumHit,
  type ArtistHit,
  type ChartTrack,
  type CountryChart,
} from "./deezer";
import { inCountry } from "./country-names";
import { t, type Locale } from "./i18n";
import { getLocale } from "./server-locale";

// Classements et tendances « de chez toi » :
// 1. le choix fait sur la page Classements (cookie « top_pays », posé par proxy.ts) ;
// 2. sinon le pays du visiteur, donné par Vercel d'après son adresse internet ;
// 3. sinon la France (la playlist « Top France » de Deezer).
export type TrendScope =
  | { kind: "pays"; chart: CountryChart; name: string }
  | { kind: "monde" }
  | { kind: "france" };

const countryName = (chart: CountryChart) => chart.name ?? chart.title.replace(/^top\s+/i, "");

// Le « Top <pays> » de Deezer pour un code pays (CI, SN, CM…), s'il existe.
// S'il y en a plusieurs (« Top Bulgarie » et « Top Bulgarie 2025 »), le plus simple.
function chartForCode(code: string, countries: CountryChart[]): CountryChart | null {
  const found = countries.filter((c) => c.code === code.toUpperCase());
  return found.sort((a, b) => a.title.length - b.title.length)[0] ?? null;
}

export const getTrendScope = cache(async (): Promise<TrendScope> => {
  const countries = await getCountryCharts();
  const choice = (await cookies()).get("top_pays")?.value;
  if (choice === "monde") return { kind: "monde" };
  if (choice === "france") return { kind: "france" };
  if (choice) {
    const chart = countries.find((c) => String(c.id) === choice);
    if (chart) return { kind: "pays", chart, name: countryName(chart) };
  }
  const code = (await headers()).get("x-vercel-ip-country");
  if (code && code.toUpperCase() !== "FR") {
    const chart = chartForCode(code, countries);
    if (chart) return { kind: "pays", chart, name: countryName(chart) };
  }
  return { kind: "france" };
});

export type Trends = { label: string; tracks: ChartTrack[]; albums: AlbumHit[] };

function localizedCountryName(code: string | null, fallback: string, locale: Locale) {
  if (!code) return fallback;
  return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? fallback;
}

// Titres et albums tendance pour le visiteur (ou pour son choix).
export async function getTrends(limit = 10): Promise<Trends> {
  const [scope, locale] = await Promise.all([getTrendScope(), getLocale()]);
  if (scope.kind !== "france") {
    const tracks = scope.kind === "monde" ? await getWorldTopTracks() : await getPlaylistTracks(scope.chart.id);
    if (tracks.length) {
      return {
        label:
          scope.kind === "monde"
            ? t(locale, "inWorld")
            : inCountry(localizedCountryName(scope.chart.code, scope.name, locale), locale),
        tracks: tracks.slice(0, limit),
        albums: await albumsFromChartTracks(tracks, limit),
      };
    }
  }
  const france = await getFranceChart();
  return { label: t(locale, "inFrance"), tracks: france.tracks.slice(0, limit), albums: france.albums.slice(0, limit) };
}

// Inscription : des artistes que le nouveau membre a des chances d'écouter. D'abord ceux
// du top de son pays, puis ceux de la musique d'ici (l'inverse en Côte d'Ivoire).
export async function getPopularArtists(): Promise<ArtistHit[]> {
  const scope = await getTrendScope();
  const ivorian = scope.kind === "pays" && scope.chart.code === "CI";
  const [top, ...scenes] = await Promise.all([
    scope.kind === "pays"
      ? getPlaylistTracks(scope.chart.id)
      : scope.kind === "monde"
        ? getWorldTopTracks()
        : getFranceTracks(),
    ...(ivorian ? ["coupe-decale", "zouglou", "rap-ivoirien"] : ["cote-divoire", "afro"]).map(getLocalScene),
  ]);
  // Un inconnu peut être classé pour un seul titre : on garde les plus suivis de chaque liste.
  const known = async (tracks: ChartTrack[], among: number, keep: number) =>
    (await artistsFromTracks(tracks, among)).sort((a, b) => b.fans - a.fans).slice(0, keep);
  const [country, ...local] = await Promise.all([
    known(top, 20, 12),
    ...scenes.map((scene) => known(scene?.tracks ?? [], 10, 5)),
  ]);
  return [...new Map((ivorian ? [...local, country] : [country, ...local]).flat().map((artist) => [artist.id, artist])).values()].slice(0, 21);
}
