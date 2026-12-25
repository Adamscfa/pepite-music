import "server-only";
import { frenchChartTitle } from "./country-names";
import { fromReserve, keepInReserve, shared } from "./shared-cache";

// API publique de Deezer : pas de clé, mais pas de CORS non plus,
// donc on l'appelle uniquement côté serveur.
const API = process.env.DEEZER_API_URL ?? "https://api.deezer.com";
const PREVIEW_CACHE_SECONDS = 1800;

function previewCacheKey() {
  return Math.floor(Date.now() / (PREVIEW_CACHE_SECONDS * 1000));
}

export type AlbumHit = {
  id: number;
  title: string;
  artist: string;
  cover: string;
  releaseType?: AlbumReleaseType;
};

export type AlbumReleaseType = "album" | "single" | "ep" | "other";

export type Track = {
  id: number;
  title: string;
  duration: number;
  preview: string;
};

export type Album = {
  id: number;
  title: string;
  artist: string;
  artistId: number;
  cover: string;
  coverSmall: string;
  year: number | null;
  genre: string | null;
  trackCount: number;
  releaseType: AlbumReleaseType;
  tracks: Track[];
};

function albumReleaseType(recordType?: string, trackCount?: number): AlbumReleaseType {
  if (trackCount === 1) return "single";
  if (recordType === "single" || recordType === "ep" || recordType === "album") return recordType;
  return "other";
}

type DeezerError = { error?: { message?: string } };

// Deezer ne doit jamais bloquer une page : chaque appel est coupé au bout de 5 secondes
// (la page s'affiche alors sans cette partie).
const TIMEOUT = 5000;

async function fetchJson<T>(url: string, revalidate: number): Promise<(T & DeezerError) | null> {
  const res = await fetch(url, { next: { revalidate }, signal: AbortSignal.timeout(TIMEOUT) });
  if (!res.ok) {
    console.error(`Deezer ${url} : réponse ${res.status}`);
    return null;
  }
  return (await res.json()) as T & DeezerError;
}

// Les classements : si Deezer ne répond pas (trop d'appels, panne), on montre la dernière
// bonne réponse au lieu d'une page vide.
const RESERVED = /^\/(playlist\/\d+\/tracks|chart\/|user\/\d+\/playlists)/;

async function get<T>(path: string, revalidate: number, reserve = RESERVED.test(path)): Promise<T | null> {
  const json = await load<T>(path, revalidate);
  if (!reserve) return json;
  if ((json as { data?: unknown[] } | null)?.data?.length) {
    await keepInReserve(path, json);
    return json;
  }
  const last = await fromReserve<T>(path);
  if (last || json) return last ?? json;
  // Rien en réserve : la limite de Deezer porte sur quelques secondes, on patiente un peu
  // et on redemande, sans passer par les réponses gardées (l'erreur y est encore).
  for (let i = 0; i < 2; i++) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const again = await load<T>(`${path}${path.includes("?") ? "&" : "?"}_essai=${Date.now()}`, 0);
    if (!again) continue;
    if ((again as { data?: unknown[] }).data?.length) await keepInReserve(path, again);
    return again;
  }
  return null;
}

async function load<T>(path: string, revalidate: number): Promise<T | null> {
  try {
    let json = await fetchJson<T>(`${API}${path}`, revalidate);
    // Deezer répond 200 même en cas d'erreur (par exemple « trop d'appels »), et cette
    // réponse resterait gardée aussi longtemps qu'une bonne. On redemande donc tout de
    // suite avec une adresse qui change toutes les 10 minutes : la bonne réponse est
    // gardée 10 minutes au lieu de laisser une rangée vide pendant des heures.
    if (json?.error) {
      const retry = `${API}${path}${path.includes("?") ? "&" : "?"}_r=${Math.floor(Date.now() / 600000)}`;
      json = await fetchJson<T>(retry, 600);
    }
    if (!json) return null;
    if (json.error) {
      console.error(`Deezer ${path} : ${JSON.stringify(json.error)}`);
      return null;
    }
    return json;
  } catch (error) {
    // Visible dans Vercel > Logs (y compris quand Deezer met plus de 5 secondes).
    console.error(`Deezer ${path} : appel impossible`, error);
    return null;
  }
}

type RawSearch = {
  data: {
    id: number;
    title: string;
    cover_medium: string;
    artist: { name: string };
    record_type?: string;
    nb_tracks?: number;
  }[];
};

export async function searchAlbums(query: string): Promise<AlbumHit[]> {
  const json = await get<RawSearch>(`/search/album?q=${encodeURIComponent(query)}&limit=8`, 3600);
  return (json?.data ?? []).map((a) => ({
    id: a.id,
    title: a.title,
    artist: a.artist.name,
    cover: a.cover_medium,
    releaseType: albumReleaseType(a.record_type, a.nb_tracks),
  }));
}

type RawAlbum = {
  id: number;
  title: string;
  cover_xl: string;
  cover_medium: string;
  release_date?: string;
  nb_tracks: number;
  record_type?: string;
  artist: { id: number; name: string };
  genres?: { data: { name: string }[] };
  tracks?: { data: { id: number; title: string; duration: number; preview: string }[] };
};

// Pour une page album ou titre : « introuvable » seulement si Deezer dit que la fiche
// n'existe pas (code 800). Si Deezer est en panne ou saturé, on réessaie une fois, puis on
// renvoie une erreur : sinon Google croirait que la page a disparu et la retirerait.
export async function findOrFail<T>(
  kind: "album" | "track",
  id: number,
  load: (id: number, retry?: boolean) => Promise<T | null>,
): Promise<T | null> {
  const found = (await load(id)) ?? (await load(id, true));
  if (found) return found;
  let code: number | undefined;
  try {
    const res = await fetch(`${API}/${kind}/${id}`, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT) });
    code = ((await res.json()) as { error?: { code?: number } }).error?.code;
  } catch {
    // Deezer injoignable : traité comme une panne ci-dessous.
  }
  if (code === 800) return null;
  throw new Error(`Deezer ne répond pas pour ${kind} ${id}`);
}

const retrySuffix = (retry: boolean) => (retry ? `&_essai=${Math.floor(Date.now() / 60000)}` : "");

export async function getAlbum(id: number, retry = false): Promise<Album | null> {
  const a = await get<RawAlbum>(`/album/${id}?_preview=${previewCacheKey()}${retrySuffix(retry)}`, PREVIEW_CACHE_SECONDS);
  if (!a) return null;
  const year = a.release_date ? Number(a.release_date.slice(0, 4)) : NaN;
  return {
    id: a.id,
    title: a.title,
    artist: a.artist.name,
    artistId: a.artist.id,
    cover: a.cover_xl,
    coverSmall: a.cover_medium,
    year: Number.isFinite(year) && year > 0 ? year : null,
    genre: a.genres?.data[0]?.name ?? null,
    trackCount: a.nb_tracks,
    releaseType: albumReleaseType(a.record_type, a.nb_tracks),
    tracks: (a.tracks?.data ?? []).map((t) => ({
      id: t.id,
      title: t.title,
      duration: t.duration,
      preview: t.preview,
    })),
  };
}

// Playlist « Les nouveautés du vendredi », tenue par l'équipe de Deezer. La liste officielle
// des sorties (/editorial/0/releases) revenait vide le 25 décembre 2026.
const NEW_RELEASES_PLAYLIST = 1478649355;

async function newReleaseTracks() {
  const json = await get<RawChartTracks>(`/playlist/${NEW_RELEASES_PLAYLIST}/tracks?limit=100`, 3600);
  const seen = new Set<number>();
  return (json?.data ?? []).filter((t) => (seen.has(t.album.id) ? false : Boolean(seen.add(t.album.id))));
}

// Une sortie récente : pas un single, pas encore à venir, pas plus vieille qu'un mois.
function isRecentAlbum(a: { release_date?: string; record_type?: string; nb_tracks?: number }) {
  const age = Date.now() - Date.parse(a.release_date ?? "");
  return albumReleaseType(a.record_type, a.nb_tracks) !== "single" && age >= 0 && age < 31 * 86400 * 1000;
}

// Les albums et EP qui viennent de sortir. La playlist ne dit ni le type ni la date : il
// faut un appel par album. On les vérifie par paquets de 10, gardés 12 heures pour tout le
// monde, et une page n'en charge que `packs` nouveaux : la liste se complète d'une visite
// à l'autre sans dépasser la limite d'appels.
export async function getNewReleases(limit = 12, packs = 1): Promise<AlbumHit[]> {
  const tracks = await newReleaseTracks();
  const albums: AlbumHit[] = [];
  for (let i = 0; i < tracks.length && albums.length < limit; i += 10) {
    const pack = tracks.slice(i, i + 10);
    const key = `nouveautes-${pack.map((t) => t.album.id).join("-")}`;
    let found: AlbumHit[] = [];
    const kept = await shared(key, 12 * 3600, async () => {
      if (packs <= 0) return null;
      packs--;
      const details = await Promise.all(
        pack.map((t) =>
          get<{ release_date?: string; record_type?: string; nb_tracks?: number }>(`/album/${t.album.id}`, 86400),
        ),
      );
      found = pack.flatMap((t, n) => {
        const a = details[n];
        if (!a || !isRecentAlbum(a)) return [];
        return {
          id: t.album.id,
          title: t.album.title,
          artist: t.artist.name,
          cover: t.album.cover_medium,
          releaseType: albumReleaseType(a.record_type, a.nb_tracks),
        };
      });
      return details.every(Boolean) ? found : null;
    });
    albums.push(...(kept ?? found));
  }
  return albums.slice(0, limit);
}

// ---- Classements ----

// Genres Deezer proposés sur la page Classements (0 = tous les genres).
export const CHART_GENRES = [
  { id: 0, name: "Tout" },
  { id: 116, name: "Rap" },
  { id: 132, name: "Pop" },
  { id: 152, name: "Rock" },
  { id: 106, name: "Électro" },
  { id: 165, name: "R&B" },
  { id: 113, name: "Dance" },
  { id: 129, name: "Jazz" },
];

// Image grise que Deezer met quand un artiste n'a pas de photo.
const NO_PHOTO = /\/artist\/\/|d41d8cd98f00b204e9800998ecf8427e/;

// Playlists officielles « Top Monde » et « Top France » de Deezer.
export const WORLD_PLAYLIST = 3155776842;
const FRANCE_PLAYLIST = 1109890291;

export type ChartTrack = TrackHit & {
  duration: number;
  preview: string;
  albumTitle: string;
  artistId: number;
  albumReleaseType: AlbumReleaseType;
  albumTrackCount?: number;
};

type RawChartTracks = {
  data: {
    id: number;
    title: string;
    duration: number;
    preview: string;
    artist: { id: number; name: string; picture_medium?: string };
    album: { id: number; title: string; cover_medium: string; record_type?: string; nb_tracks?: number };
  }[];
};

const chartTrack = (t: RawChartTracks["data"][number]): ChartTrack => ({
  id: t.id,
  title: t.title,
  duration: t.duration,
  preview: t.preview,
  artist: t.artist.name,
  artistId: t.artist.id,
  albumId: t.album.id,
  albumTitle: t.album.title,
  cover: t.album.cover_medium,
  albumReleaseType: albumReleaseType(t.album.record_type, t.album.nb_tracks),
  albumTrackCount: t.album.nb_tracks,
});

// Top titres, albums et artistes d'un genre. Deezer classe selon le pays du serveur :
// pour la France, utiliser getFranceChart.
export async function getChart(genre: number) {
  const [tracks, albums, artists] = await Promise.all([
    get<RawChartTracks>(`/chart/${genre}/tracks?limit=50`, 3600),
    get<RawSearch>(`/chart/${genre}/albums?limit=20`, 3600),
    genre ? null : get<RawArtists>(`/chart/${genre}/artists?limit=20`, 3600),
  ]);
  return {
    tracks: (tracks?.data ?? []).map(chartTrack),
    albums: (albums?.data ?? []).map((a) => ({
      id: a.id,
      title: a.title,
      artist: a.artist.name,
      cover: a.cover_medium,
      releaseType: albumReleaseType(a.record_type, a.nb_tracks),
    })).filter((album) => album.releaseType !== "single"),
    // Deezer donne les mêmes « top artistes » quel que soit le genre : pour un genre,
    // on prend donc les artistes de ses titres les plus écoutés.
    artists: genre
      ? await artistsFromTracks((tracks?.data ?? []).map(chartTrack))
      : (artists?.data ?? []).map((a) => ({ id: a.id, name: a.name, picture: a.picture_medium })),
  };
}

export async function getPlaylistTracks(id: number): Promise<ChartTrack[]> {
  const json = await get<RawChartTracks>(`/playlist/${id}/tracks?limit=50`, 3600);
  return (json?.data ?? []).map(chartTrack);
}

export const getWorldTopTracks = () => getPlaylistTracks(WORLD_PLAYLIST);

// Les objets album inclus dans les pistes Deezer ne contiennent souvent ni type ni
// nombre de titres. Relire la fiche album évite de placer ces singles dans le top albums.
// « null » : Deezer n'a pas répondu.
async function getChartAlbumReleaseType(track: ChartTrack): Promise<AlbumReleaseType | null> {
  if (track.albumTrackCount !== undefined) return track.albumReleaseType;
  const album = await get<{ record_type?: string; nb_tracks?: number }>(`/album/${track.albumId}`, 3600);
  return album ? albumReleaseType(album.record_type, album.nb_tracks) : null;
}

// onUnknown : appelé quand un album est gardé sans que Deezer ait pu donner son type.
export async function albumsFromChartTracks(
  tracks: ChartTrack[],
  limit: number,
  onUnknown?: () => void,
): Promise<AlbumHit[]> {
  const seen = new Set<number>();
  const candidates = tracks.filter((track) => {
    if (seen.has(track.albumId)) return false;
    seen.add(track.albumId);
    return track.albumReleaseType !== "single";
  });
  const albums: AlbumHit[] = [];

  // Vérifier par petits lots, en gardant l'ordre du classement et en s'arrêtant
  // dès que le nombre d'albums demandé est atteint.
  for (let i = 0; i < candidates.length && albums.length < limit; i += 10) {
    const batch = await Promise.all(
      candidates.slice(i, i + 10).map(async (track) => ({
        track,
        releaseType: await getChartAlbumReleaseType(track),
      })),
    );
    for (const { track, releaseType } of batch) {
      if (releaseType === "single") continue;
      if (releaseType === null) onUnknown?.();
      albums.push({
        id: track.albumId,
        title: track.albumTitle,
        artist: track.artist,
        cover: track.cover,
        releaseType: releaseType ?? track.albumReleaseType,
      });
      if (albums.length >= limit) break;
    }
  }
  return albums;
}

// Les artistes d'un classement, tirés de ses titres, dans l'ordre (15 au plus, sauf demande contraire).
// Photo de l'artiste ; s'il n'en a pas (image grise par défaut de Deezer), on prend la
// pochette de son titre classé, pour ne perdre personne.
export async function artistsFromTracks(tracks: ChartTrack[], limit = 15): Promise<(ArtistHit & { fans: number })[]> {
  const firstTrack = new Map<number, ChartTrack>();
  for (const t of tracks) {
    if (!firstTrack.has(t.artistId) && firstTrack.size < limit) firstTrack.set(t.artistId, t);
  }
  return Promise.all(
    [...firstTrack.values()].map(async (t) => {
      const a = await getArtist(t.artistId);
      // Fiche reçue sans photo : la pochette. Fiche non reçue : l'adresse Deezer qui mène
      // directement à la photo, chargée par le navigateur du visiteur.
      const photo = !a
        ? `https://api.deezer.com/artist/${t.artistId}/image?size=big`
        : a.picture && !NO_PHOTO.test(a.picture)
          ? a.picture
          : t.cover;
      return { id: t.artistId, name: a?.name ?? t.artist, picture: photo, fans: a?.fans ?? 0 };
    }),
  );
}

// Un top par pays (ou le Top Monde) affiché comme le top France : titres, mais aussi
// les albums et les artistes qui y figurent, dans l'ordre du classement.
export async function getPlaylistChart(id: number) {
  const tracks = await getPlaylistTracks(id);
  const albums = await albumsFromChartTracks(tracks, 20);
  const artists = await artistsFromTracks(tracks);
  return { tracks, albums, artists };
}

// ---- Top France ----

// La playlist « Top France », la même quel que soit le pays du serveur. Lue à chaque fois
// (un seul appel) : les adresses des extraits qu'elle contient expirent en 15 minutes.
async function francePlaylist() {
  const json = await get<RawChartTracks>(`/playlist/${FRANCE_PLAYLIST}/tracks?limit=50`, 3600);
  return json?.data ?? [];
}

// Trouver les albums demande un appel par album (environ 20 pour en garder 12) : le résultat est gardé
// 6 heures pour tout le monde, sauf si Deezer n'a pas répondu à tout.
async function franceAlbums(tracks: ChartTrack[]): Promise<AlbumHit[]> {
  let albums: AlbumHit[] = [];
  const kept = await shared("top-france-albums", 6 * 3600, async () => {
    let complete = true;
    albums = await albumsFromChartTracks(tracks, 12, () => (complete = false));
    return complete && albums.length ? albums : null;
  });
  return kept ?? albums;
}

// Le top France : titres, albums et artistes. Si la playlist ne répond pas, le classement
// général de Deezer, qui dépend du pays du serveur.
export async function getFranceChart(): Promise<{ tracks: ChartTrack[]; albums: AlbumHit[]; artists: ArtistHit[] }> {
  const raw = await francePlaylist();
  if (!raw.length) return getChart(0);
  const tracks = raw.map(chartTrack);
  // La playlist donne déjà la photo des artistes : aucun appel de plus.
  const artists = new Map<number, ArtistHit>();
  for (const { artist, album } of raw) {
    if (artists.has(artist.id) || artists.size >= 15) continue;
    const photo = artist.picture_medium;
    artists.set(artist.id, {
      id: artist.id,
      name: artist.name,
      picture: photo && !NO_PHOTO.test(photo) ? photo : album.cover_medium,
    });
  }
  return { tracks, albums: await franceAlbums(tracks), artists: [...artists.values()] };
}

// Seulement les titres du top France (un appel), avec le même secours.
export async function getFranceTracks(): Promise<ChartTrack[]> {
  const raw = await francePlaylist();
  return raw.length ? raw.map(chartTrack) : (await getChart(0)).tracks;
}

// Compte « Deezer Charts », qui publie une playlist « Top <pays> » par pays.
const CHARTS_USER = 637006841;

// code (CI, SN…) et name (« Côte d'Ivoire ») : seulement pour un vrai top de pays.
export type CountryChart = { id: number; title: string; code: string | null; name: string | null };

type RawPlaylists = {
  data: { id: number; title: string; user?: { name: string }; picture_medium?: string; link?: string }[];
  next?: string;
};

const isCountryTop = (p: { id: number; title: string }) =>
  /^Top [^0-9]/i.test(p.title) && p.id !== WORLD_PLAYLIST && !/worldwide|monde/i.test(p.title);

const byDeezerCharts = (p: { user?: { name: string } }) => /^deezer charts$/i.test(p.user?.name?.trim() ?? "");

// Pays pour lesquels Deezer publie (ou a publié) un « Top <pays> », avec le nom anglais
// utilisé dans le titre. Sert à aller chercher chaque top un par un quand la liste du
// compte Deezer Charts ne répond pas ou est incomplète.
const CHART_COUNTRIES = [
  "Algeria", "Angola", "Argentina", "Australia", "Austria", "Belgium", "Bolivia", "Brazil",
  "Bulgaria", "Cameroon", "Canada", "Chile", "Colombia", "Costa Rica", "Croatia", "Czech Republic",
  "Ivory Coast", "Denmark", "DR Congo", "Dominican Republic", "Ecuador", "Egypt", "El Salvador",
  "Estonia", "Finland", "France", "Gabon", "Germany", "Ghana", "Greece", "Guatemala", "Honduras",
  "Hungary", "Indonesia", "Ireland", "Israel", "Italy", "Japan", "Jordan", "Kenya", "Latvia",
  "Lebanon", "Lithuania", "Madagascar", "Malaysia", "Mali", "Mexico", "Morocco", "Netherlands",
  "New Zealand", "Nigeria", "Norway", "Panama", "Paraguay", "Peru", "Philippines", "Poland",
  "Portugal", "Romania", "Saudi Arabia", "Senegal", "Serbia", "Singapore", "Slovakia", "Slovenia",
  "South Africa", "South Korea", "Spain", "Sweden", "Switzerland", "Tanzania", "Thailand",
  "Tunisia", "Turkey", "UAE", "Uganda", "UK", "Ukraine", "Uruguay", "USA", "Venezuela", "Zambia",
];

// Toutes les playlists du compte Deezer Charts, page par page (100 par page).
async function chartsAccountPlaylists() {
  const all: RawPlaylists["data"] = [];
  for (let index = 0; index < 500; index += 100) {
    const page = await get<RawPlaylists>(`/user/${CHARTS_USER}/playlists?limit=100&index=${index}`, 86400);
    all.push(...(page?.data ?? []));
    if (!page?.next || !page.data?.length) break;
  }
  return all.filter(isCountryTop);
}

// Un « Top <pays> » trouvé par la recherche Deezer, seulement s'il vient de Deezer Charts.
async function searchCountryTop(country: string) {
  const found = await get<RawPlaylists>(`/search/playlist?q=${encodeURIComponent(`Top ${country}`)}&limit=25`, 86400);
  const want = `top ${country}`.toLowerCase();
  return (found?.data ?? []).find((p) => byDeezerCharts(p) && p.title.trim().toLowerCase() === want) ?? null;
}

// Pays cherchés en premier (le public de Pépite), avant le reste de la liste.
const FIRST = ["Ivory Coast", "Senegal", "Cameroon", "Mali", "DR Congo", "Gabon", "Nigeria", "Ghana",
  "Morocco", "Algeria", "Tunisia", "South Africa", "Kenya", "France", "Belgium", "Canada", "USA", "UK"];

// Liste gardée en mémoire 6 heures (et un seul calcul à la fois), pour ne pas refaire
// des dizaines d'appels à Deezer à chaque page.
let memo: { at: number; list: CountryChart[] } | null = null;
let running: Promise<CountryChart[]> | null = null;

// Les tops par pays, triés par nom. D'abord la liste du compte Deezer Charts ; pour les
// pays qui n'y sont pas, on cherche leur top un par un, par paquets de 10, pendant
// 3 secondes au plus : la page ne doit jamais attendre plus longtemps. Chaque réponse
// de Deezer est gardée une journée, donc la liste se complète d'une visite à l'autre.
export async function getCountryCharts(): Promise<CountryChart[]> {
  if (memo && Date.now() - memo.at < 6 * 3600 * 1000) return memo.list;
  running ??= buildCountryCharts().finally(() => (running = null));
  return running;
}

async function buildCountryCharts(): Promise<CountryChart[]> {
  const deadline = Date.now() + 3000;
  const list = await chartsAccountPlaylists();
  const have = new Set(list.map((p) => p.title.trim().toLowerCase()));
  const order = [...FIRST, ...CHART_COUNTRIES.filter((c) => !FIRST.includes(c))];
  const missing = order.filter((c) => !have.has(`top ${c}`.toLowerCase()));
  let complete = true;
  for (let i = 0; i < missing.length; i += 10) {
    if (Date.now() > deadline) {
      complete = false;
      break;
    }
    const found = await Promise.all(missing.slice(i, i + 10).map(searchCountryTop));
    for (const p of found) if (p && isCountryTop(p)) list.push(p);
  }
  const unique = new Map(list.map((p) => [p.id, { id: p.id, ...frenchChartTitle(p.title) }]));
  const result = [...unique.values()].sort((a, b) => a.title.localeCompare(b.title, "fr"));
  // Liste incomplète (Deezer lent) : gardée 5 minutes seulement, puis on complète.
  memo = { at: complete ? Date.now() : Date.now() - 6 * 3600 * 1000 + 5 * 60 * 1000, list: result };
  return result;
}

// Une page isolée (comme le rendu de l'affiche) peut recevoir un ID avant que
// sa liste locale des tops pays soit complète. Retrouver alors le pays par l'ID Deezer.
export async function getCountryChart(id: number): Promise<CountryChart | null> {
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  const playlist = await get<{ id: number; title: string }>(`/playlist/${id}`, 86400);
  if (!playlist || playlist.id !== id || !isCountryTop(playlist)) return null;
  const parsed = frenchChartTitle(playlist.title);
  return parsed.code ? { id, ...parsed } : null;
}

export type ArtistHit = { id: number; name: string; picture: string };

type RawArtists = { data: { id: number; name: string; picture_medium: string }[] };

export async function searchArtists(query: string, limit = 3): Promise<ArtistHit[]> {
  const json = await get<RawArtists>(`/search/artist?q=${encodeURIComponent(query)}&limit=${limit}`, 3600);
  return (json?.data ?? []).map((a) => ({ id: a.id, name: a.name, picture: a.picture_medium }));
}

export type PlaylistHit = { id: number; title: string; creator: string; cover: string; link: string };

export async function searchPlaylists(query: string): Promise<PlaylistHit[]> {
  const json = await get<RawPlaylists>(`/search/playlist?q=${encodeURIComponent(query)}&limit=8`, 3600);
  return (json?.data ?? []).map((playlist) => ({
    id: playlist.id,
    title: playlist.title,
    creator: playlist.user?.name ?? "Deezer",
    cover: playlist.picture_medium ?? "",
    link: playlist.link ?? `https://www.deezer.com/playlist/${playlist.id}`,
  }));
}

export type Artist = { id: number; name: string; picture: string; fans: number };

export async function getArtist(id: number): Promise<Artist | null> {
  const a = await get<{ id: number; name: string; picture_xl: string; nb_fan: number }>(`/artist/${id}`, 86400);
  return a ? { id: a.id, name: a.name, picture: a.picture_xl, fans: a.nb_fan } : null;
}

export type ArtistAlbum = AlbumHit & { year: number | null; type: string };

type RawArtistAlbums = {
  data: { id: number; title: string; cover_medium: string; release_date?: string; record_type: string; fans?: number; genre_id?: number }[];
};

// Discographie d'un artiste, du plus récent au plus ancien.
export async function getArtistAlbums(artist: Artist): Promise<ArtistAlbum[]> {
  const json = await get<RawArtistAlbums>(`/artist/${artist.id}/albums?limit=100`, 86400);
  return (json?.data ?? [])
    .map((a) => {
      const year = a.release_date ? Number(a.release_date.slice(0, 4)) : NaN;
      return {
        id: a.id,
        title: a.title,
        artist: artist.name,
        cover: a.cover_medium,
        year: Number.isFinite(year) && year > 0 ? year : null,
        type: a.record_type,
        releaseType: albumReleaseType(a.record_type),
      };
    })
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
}

// Les albums les plus connus d'un artiste (les plus aimés sur Deezer d'abord), pour
// l'inscription, avec ses genres principaux. Les singles ne viennent qu'après les
// albums et EP : certains artistes n'ont presque que des singles.
export async function getArtistFavorites(id: number, limit = 8): Promise<{ albums: AlbumHit[]; genres: number[] }> {
  const [artist, json] = await Promise.all([
    getArtist(id),
    get<RawArtistAlbums>(`/artist/${id}/albums?limit=100`, 86400),
  ]);
  if (!artist || !json?.data) return { albums: [], genres: [] };

  const count = new Map<number, number>();
  for (const { genre_id } of json.data) {
    if (genre_id && genre_id > 0) count.set(genre_id, (count.get(genre_id) ?? 0) + 1);
  }
  const genres = [...count].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([genre]) => genre);

  // Une seule version de chaque album (« Titre » et « Titre (Deluxe) »).
  const seen = new Set<string>();
  const albums = json.data
    .filter((a) => a.record_type !== "compile")
    .sort(
      (a, b) =>
        Number(a.record_type === "single") - Number(b.record_type === "single") || (b.fans ?? 0) - (a.fans ?? 0),
    )
    .filter((a) => {
      const name = a.title.toLowerCase().replace(/\s*[([].*$/, "") || a.title.toLowerCase();
      return seen.has(name) ? false : Boolean(seen.add(name));
    })
    .slice(0, limit)
    .map((a) => ({
      id: a.id,
      title: a.title,
      artist: artist.name,
      cover: a.cover_medium,
      releaseType: albumReleaseType(a.record_type),
    }));
  return { albums, genres };
}

export type TrackHit = { id: number; title: string; artist: string; albumId: number; cover: string };

type RawArtistTopTracks = {
  data: {
    id: number;
    title: string;
    artist: { name: string };
    album: { id: number; cover_medium: string };
  }[];
};

export async function getArtistTopTracks(artistId: number, limit = 6): Promise<TrackHit[]> {
  if (!Number.isSafeInteger(artistId) || artistId <= 0) return [];
  const json = await get<RawArtistTopTracks>(
    `/artist/${artistId}/top?limit=${Math.min(Math.max(limit, 4), 6)}`,
    86400,
  );
  return (json?.data ?? []).map((track) => ({
    id: track.id,
    title: track.title,
    artist: track.artist.name,
    albumId: track.album.id,
    cover: track.album.cover_medium,
  }));
}

type RawTracks = {
  data: { id: number; title: string; artist: { name: string }; album: { id: number; cover_medium: string } }[];
};

export async function searchTracks(query: string): Promise<TrackHit[]> {
  const json = await get<RawTracks>(`/search/track?q=${encodeURIComponent(query)}&limit=5`, 3600);
  return (json?.data ?? []).map((t) => ({
    id: t.id,
    title: t.title,
    artist: t.artist.name,
    albumId: t.album.id,
    cover: t.album.cover_medium,
  }));
}

export type TrackDetail = Track & {
  artist: string;
  artistId: number;
  albumId: number;
  albumTitle: string;
  cover: string;
  coverSmall: string;
  year: number | null;
};

type RawTrack = {
  id: number;
  title: string;
  duration: number;
  preview: string;
  release_date?: string;
  artist: { id: number; name: string };
  album: { id: number; title: string; cover_xl: string; cover_medium: string };
};

export async function getTrack(id: number, retry = false): Promise<TrackDetail | null> {
  const t = await get<RawTrack>(`/track/${id}?_preview=${previewCacheKey()}${retrySuffix(retry)}`, PREVIEW_CACHE_SECONDS);
  if (!t) return null;
  const year = t.release_date ? Number(t.release_date.slice(0, 4)) : NaN;
  return {
    id: t.id,
    title: t.title,
    duration: t.duration,
    preview: t.preview,
    artist: t.artist.name,
    artistId: t.artist.id,
    albumId: t.album.id,
    albumTitle: t.album.title,
    cover: t.album.cover_xl,
    coverSmall: t.album.cover_medium,
    year: Number.isFinite(year) && year > 0 ? year : null,
  };
}

// ---- Explorer ----

export type Genre = { id: number; name: string; picture: string };

// Les genres musicaux de Deezer, avec leur image.
export async function getGenres(): Promise<Genre[]> {
  const json = await get<{ data: { id: number; name: string; picture_medium: string }[] }>("/genre", 86400);
  return (json?.data ?? []).filter((g) => g.id !== 0).map((g) => ({ id: g.id, name: g.name, picture: g.picture_medium }));
}

// Artistes qui viennent de sortir quelque chose, tirés des nouveautés Deezer.
// Ceux déjà dans le top des artistes les plus écoutés sont mis de côté.
export async function getFreshArtists(limit = 12): Promise<(ArtistHit & { album: string })[]> {
  const [releases, top] = await Promise.all([
    newReleaseTracks(),
    get<RawArtists>("/chart/0/artists?limit=50", 3600),
  ]);
  const known = new Set((top?.data ?? []).map((a) => a.id));
  const seen = new Map<number, ArtistHit & { album: string }>();
  for (const { artist, album } of releases) {
    if (known.has(artist.id) || seen.has(artist.id)) continue;
    const photo = artist.picture_medium;
    seen.set(artist.id, {
      id: artist.id,
      name: artist.name,
      picture: photo && !NO_PHOTO.test(photo) ? photo : album.cover_medium,
      album: album.title,
    });
  }
  return [...seen.values()].slice(0, limit);
}

// ---- Musique d'ici ----

type RawPlaylistHits = { data: { id: number; title: string; picture_medium: string; user?: { name: string } }[] };

// Une playlist trouvée par recherche, de préférence publiée par Deezer.
async function findPlaylist(query: string) {
  const json = await get<RawPlaylistHits>(`/search/playlist?q=${encodeURIComponent(query)}&limit=15`, 86400, true);
  const list = json?.data ?? [];
  const best = list.find((p) => /deezer/i.test(p.user?.name ?? "")) ?? list[0];
  return best ? { id: best.id, title: best.title, picture: best.picture_medium } : null;
}

// Les rubriques « Made in Côte d'Ivoire » de la page Explorer.
export const LOCAL_SCENES = [
  { slug: "cote-divoire", name: "Top Côte d'Ivoire", query: "Top Côte d'Ivoire" },
  { slug: "coupe-decale", name: "Coupé-décalé", query: "coupé décalé" },
  { slug: "zouglou", name: "Zouglou", query: "zouglou" },
  { slug: "rap-ivoirien", name: "Rap ivoirien", query: "rap ivoirien" },
  { slug: "afro", name: "Afrobeats", query: "afrobeats hits" },
] as const;

export async function getLocalScene(slug: string) {
  const scene = LOCAL_SCENES.find((s) => s.slug === slug);
  if (!scene) return null;
  let playlist: { id: number; title: string } | null = null;
  if (scene.slug === "cote-divoire") {
    // Le top officiel du pays, s'il est dans la liste des tops Deezer.
    const countries = await getCountryCharts();
    playlist = countries.find((c) => /c[ôo]te d.?ivoire|ivory coast/i.test(c.title)) ?? null;
  }
  playlist ??= await findPlaylist(scene.query);
  const tracks = playlist ? await getPlaylistTracks(playlist.id) : [];
  return { ...scene, tracks };
}

// ---- Recommandations ----

export async function getRelatedArtists(artistId: number, limit = 4): Promise<Artist[]> {
  const json = await get<{ data: { id: number; name: string; picture_medium: string; nb_fan: number }[] }>(
    `/artist/${artistId}/related?limit=${limit}`,
    86400,
  );
  return (json?.data ?? []).map((a) => ({ id: a.id, name: a.name, picture: a.picture_medium, fans: a.nb_fan }));
}
