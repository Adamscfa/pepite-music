import { getArtistFavorites, type AlbumHit } from "@/lib/deezer";
import { t, type Locale } from "@/lib/i18n";
import { getPopularArtists, getTrends } from "@/lib/trends";
import ArtistPicker from "./ArtistPicker";
import RateStep from "./RateStep";

// Étape 1 : les artistes que la personne écoute.
export async function ArtistsStep({ locale }: { locale: Locale }) {
  const artists = await getPopularArtists();
  return (
    <>
      <h1>{t(locale, "artistsQuestion")}</h1>
      <p className="small">{t(locale, "artistsInstruction")}</p>
      <ArtistPicker popular={artists} locale={locale} />
    </>
  );
}

// Étape 2 : les albums les plus connus des artistes choisis, un artiste après l'autre,
// puis les albums du moment dans le pays du visiteur.
export async function AlbumsStep({ artists, locale }: { artists: number[]; locale: Locale }) {
  const [favorites, trends] = await Promise.all([
    Promise.all(artists.map((id) => getArtistFavorites(id))),
    getTrends(20),
  ]);
  const longest = Math.max(0, ...favorites.map((f) => f.albums.length));
  const mixed = Array.from({ length: longest }, (_, rank) => favorites.flatMap((f) => f.albums[rank] ?? [])).flat();
  const albums: AlbumHit[] = [...new Map([...mixed, ...trends.albums].map((a) => [a.id, a])).values()];
  return (
    <>
      <h1>{t(locale, "firstAlbumsTitle")}</h1>
      <p className="small">{t(locale, "firstAlbumsInstruction")}</p>
      <RateStep suggestions={albums} locale={locale} />
    </>
  );
}
