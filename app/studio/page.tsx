import Icon from "@/components/Icon";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAlbum, getArtist, getArtistTopTracks, getTrack } from "@/lib/deezer";
import { getCurrentProfile } from "@/lib/data";
import {
  getStudio,
  getStudioDuelLabels,
  getStudioVideoCaption,
  getStudioVideoHook,
  isStudioCaptionLocale,
  POSTER_COLORS,
  STUDIO_IMAGE_VERSION,
  STUDIO_LOCALES,
  studioCountryLabel,
  THEMES,
  type StudioKind,
  type StudioItem,
  type StudioTheme,
} from "@/lib/studio";
import { siteLabel } from "@/lib/og";
import StudioSlides from "./StudioSlides";
import StudioRatingPicker from "./StudioRatingPicker";
import StudioArtistFavoritesPicker from "./StudioArtistFavoritesPicker";
import StudioVideo from "./StudioVideo";

export const metadata: Metadata = { title: "Studio TikTok" };

async function loadRatingItem(value: string): Promise<StudioItem | null> {
  const match = value.match(/^(album|titre|artiste):([1-9]\d*)$/);
  if (!match) return null;
  const id = Number(match[2]);
  if (!Number.isSafeInteger(id)) return null;

  if (match[1] === "artiste") {
    const artist = await getArtist(id);
    return artist
      ? { kind: "artiste", id, title: artist.name, artist: artist.name, cover: artist.picture }
      : null;
  }
  if (match[1] === "titre") {
    const track = await getTrack(id);
    return track
      ? { kind: "titre", id, title: track.title, artist: track.artist, cover: track.cover }
      : null;
  }
  const album = await getAlbum(id);
  return album
    ? { kind: "album", id, title: album.title, artist: album.artist, cover: album.cover }
    : null;
}

// Réservé aux admins : prépare un carrousel d'images verticales pour TikTok.
export default async function StudioPage({ searchParams }: PageProps<"/studio">) {
  const me = await getCurrentProfile();
  if (!me?.is_admin) notFound();
  const p = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const requestedTheme = one(p.theme);
  const theme = (THEMES.find((t) => t.id === requestedTheme)?.id ?? "pays") as StudioTheme;
  const rawKind = one(p.type);
  const kind: StudioKind =
    theme === "notes" || theme === "sorties"
      ? "albums"
      : rawKind === "titres" || rawKind === "artistes"
        ? rawKind
        : "albums";
  // Format : carrousel (une image par album), affiche Top 10 (une seule image), ou vidéo
  // (« note » : 4 albums à noter ; « duel » : 2 manches de 1 contre 2).
  const FORMATS = [
    "carrousel",
    "affiche",
    "video-note",
    "video-duel",
    "question-note",
    "artist-favorites",
  ] as const;
  const format = FORMATS.find((f) => f === one(p.format)) ?? "carrousel";
  const isVideo = format === "video-note" || format === "video-duel";
  const isRatingQuestion = format === "question-note";
  const isArtistFavorites = format === "artist-favorites";
  const rawLocale = one(p.langue);
  const requestedLocale = isStudioCaptionLocale(rawLocale) ? rawLocale : "";
  const contentLocale =
    (format === "affiche" || isVideo || isRatingQuestion || isArtistFavorites) && requestedLocale
      ? requestedLocale
      : undefined;
  const color = Object.hasOwn(POSTER_COLORS, one(p.couleur)) ? one(p.couleur) : one(p.couleur) === "pays" ? "pays" : "noir";
  const count = format === "affiche" ? 10 : [5, 10].includes(Number(one(p.nombre))) ? Number(one(p.nombre)) : 10;
  const seed = Number(one(p.graine)) || 1;
  const requestedCountryId = p.pays === undefined ? undefined : Number(one(p.pays)) || -1;
  const ratingItem = isRatingQuestion ? await loadRatingItem(one(p.element)) : null;
  const artistId = Number(one(p.artiste));
  const favoriteCount = [4, 5, 6].includes(Number(one(p.nombre))) ? Number(one(p.nombre)) : 6;
  const [favoriteArtist, favoriteTracks] =
    isArtistFavorites && Number.isSafeInteger(artistId) && artistId > 0
      ? await Promise.all([getArtist(artistId), getArtistTopTracks(artistId, favoriteCount)])
      : [null, []];
  const ratingLocale = contentLocale ?? "fr";
  const ratingCopy = {
    fr: `Et toi, tu lui donnes combien sur 5 étoiles ?\n${ratingItem?.title ?? "À toi de noter"} · ${ratingItem?.artist ?? ""}\n#musique #pepitemusic`,
    en: `What rating would you give it out of 5?\n${ratingItem?.title ?? "Your turn to rate"} · ${ratingItem?.artist ?? ""}\n#music #pepitemusic`,
    es: `¿Qué nota le pondrías del 1 al 5?\n${ratingItem?.title ?? "Te toca puntuar"} · ${ratingItem?.artist ?? ""}\n#musica #pepitemusic`,
  }[ratingLocale];
  const artistFavoriteItems = (favoriteTracks.length >= 4 ? favoriteTracks : []).map((track) => ({
    kind: "titre" as const,
    id: track.id,
    title: track.title,
    artist: track.artist,
    cover: track.cover,
  }));
  const artistFavoriteCopy = favoriteArtist
    ? {
        fr: `Ton titre préféré de ${favoriteArtist.name} ?\nChoisis dans la grille et dis-nous ton favori en commentaire ! #musique #pepitemusic`,
        en: `What's your favorite song by ${favoriteArtist.name}?\nPick one from the grid and tell us in the comments! #music #pepitemusic`,
        es: `¿Cuál es tu canción favorita de ${favoriteArtist.name}?\nElige una y cuéntanos en los comentarios. #musica #pepitemusic`,
      }[ratingLocale]
    : "Choisis un artiste pour préparer la question.";
  const studioData = isRatingQuestion
    ? {
        heading: "Choisis une œuvre à faire noter",
        items: ratingItem ? [ratingItem] : [],
        caption: ratingCopy,
        captionLocale: ratingLocale,
        country: null,
        countries: [],
        poster: { title: "QUESTION", place: "À TOI DE NOTER", footer: "", color: "vert" as const },
      }
    : isArtistFavorites
      ? {
          heading: favoriteArtist ? `Ton titre préféré de ${favoriteArtist.name} ?` : "Choisis un artiste",
          items: artistFavoriteItems,
          caption: artistFavoriteCopy,
          captionLocale: ratingLocale,
          country: null,
          countries: [],
          poster: {
            title: "TON TITRE PRÉFÉRÉ",
            place: favoriteArtist?.name ?? "DE L’ARTISTE ?",
            footer: "TON CHOIX EN COMMENTAIRE",
            color: "vert" as const,
          },
        }
    : await getStudio({
        theme,
        kind,
        // pays vide = la France choisie dans le menu ; absent = le pays du visiteur.
        countryId: requestedCountryId,
        count,
        seed,
        locale: contentLocale,
      });
  const { heading, items, caption, captionLocale, country, countries, poster } = studioData;

  const k = kind === "titres" ? "titre" : kind === "artistes" ? "artiste" : "album";
  const enc = encodeURIComponent;
  const posterQuery = new URLSearchParams({
    s: "affiche",
    v: "2",
    theme,
    type: kind,
    pays: country ? String(country.id) : requestedCountryId && requestedCountryId > 0 ? String(requestedCountryId) : "",
    graine: String(seed),
    couleur: color,
    ...(contentLocale ? { langue: contentLocale } : {}),
  });
  const posterSlides = [
    {
      src: `/studio/image?${posterQuery}&v=${STUDIO_IMAGE_VERSION}`,
      name: `affiche-${poster.title}-${poster.place}`.replace(/[^\p{L}\p{N} -]/gu, "").slice(0, 60),
      label: `${poster.title} · ${poster.place}`,
    },
  ];
  const ratingSlides = ratingItem
    ? [
        {
          src: `/studio/image?s=rating&v=${STUDIO_IMAGE_VERSION}&k=${ratingItem.kind}&id=${ratingItem.id}&langue=${ratingLocale}`,
          name: `note-${ratingItem.title}`.replace(/[^\p{L}\p{N} -]/gu, "").slice(0, 60),
          label: `${ratingItem.title} · ${ratingItem.artist}`,
        },
      ]
    : [];
  const artistFavoritesSlides =
    favoriteArtist && artistFavoriteItems.length
      ? [
          {
            src: `/studio/image?s=artist-favorites&v=${STUDIO_IMAGE_VERSION}&id=${favoriteArtist.id}&count=${favoriteCount}&langue=${ratingLocale}`,
            name: `favori-${favoriteArtist.name}`.replace(/[^\p{L}\p{N} -]/gu, "").slice(0, 60),
            label: `Ton titre préféré de ${favoriteArtist.name} ?`,
          },
        ]
      : [];
  const carouselSlides = [
    {
      src: `/studio/image?s=intro&v=${STUDIO_IMAGE_VERSION}&k=${k}&h=${enc(heading)}&c=${items
        .slice(0, 4)
        .map((i) => i.id)
        .join(",")}`,
      name: "00-intro",
      label: "Couverture",
    },
    ...items.map((item, i) => ({
      src: `/studio/image?s=item&v=${STUDIO_IMAGE_VERSION}&k=${k}&id=${item.id}&n=${theme === "sorties" || theme === "hasard" ? 0 : i + 1}`,
      name: `${String(i + 1).padStart(2, "0")}-${item.title}`.replace(/[^\p{L}\p{N} -]/gu, "").slice(0, 40),
      label: `${i + 1}. ${item.title} · ${item.artist}`,
    })),
    { src: `/studio/image?s=fin&v=${STUDIO_IMAGE_VERSION}`, name: `${String(items.length + 1).padStart(2, "0")}-fin`, label: "Fin · lien en bio" },
  ];
  const slides =
    format === "affiche"
      ? posterSlides
      : isRatingQuestion
        ? ratingSlides
        : isArtistFavorites
          ? artistFavoritesSlides
          : carouselSlides;

  // Vidéos : les 4 premiers de la liste, et un texte de publication adapté.
  const videoItems = items.slice(0, 4).map((i) => ({
    id: i.id,
    title: i.title,
    artist: i.artist,
    cover: i.cover,
  }));
  const videoTags = {
    fr: "#musique #musiquetiktok #pepitemusic",
    en: "#music #musictiktok #pepitemusic",
    es: "#musica #musictiktok #pepitemusic",
  }[captionLocale];
  const duelLabels = getStudioDuelLabels(captionLocale, kind);
  const videoCaption = getStudioVideoCaption(
    format === "video-duel" ? "duel" : "note",
    captionLocale,
    videoTags,
    duelLabels.question,
    duelLabels.vote,
  );
  const defaultHook = getStudioVideoHook(captionLocale, kind);
  const remix = new URLSearchParams({
    theme,
    type: kind,
    nombre: String(count),
    graine: String(seed + 1),
    pays: country ? String(country.id) : requestedCountryId && requestedCountryId > 0 ? String(requestedCountryId) : "",
    format,
    couleur: color,
    ...(contentLocale ? { langue: contentLocale } : {}),
  });

  return (
    <div className="studio">
      <div className="eyebrow">Réservé aux admins</div>
      <h1>Studio TikTok</h1>
      {isRatingQuestion ? (
        <p className="small">Choisis un album, un titre ou un artiste : le Studio crée une affiche avec sa pochette et cinq étoiles à noter.</p>
      ) : isArtistFavorites ? (
        <p className="small">Choisis un artiste : le Studio prépare une affiche avec ses titres les plus populaires pour inviter chacun à donner son favori en commentaire.</p>
      ) : (
        <p className="small">
          Choisis un thème, puis enregistre les images et poste-les ensemble en <b>carrousel photo</b> sur TikTok,
          avec le texte ci-dessous. Mets le lien de Pépite Music dans ta bio : les liens ne sont pas cliquables dans les
          publications.
        </p>
      )}

      <form className="studio-form">
        <label>
          Format
          <select name="format" defaultValue={format} className="select">
            <option value="carrousel">Carrousel (une image par album)</option>
            <option value="affiche">Affiche Top 10 (une seule image)</option>
            <option value="question-note">Question « Tu lui donnes combien ? »</option>
            <option value="artist-favorites">Question « Ton titre préféré de… ? »</option>
            <option value="video-note">Vidéo « Ta note ? » (jusqu’à 4 titres ou albums)</option>
            <option value="video-duel">Vidéo duel (2 ou 4 titres ou albums)</option>
          </select>
        </label>
        {isRatingQuestion ? (
          <StudioRatingPicker initialItem={ratingItem} />
        ) : isArtistFavorites ? (
          <>
            <StudioArtistFavoritesPicker
              initialArtist={
                favoriteArtist
                  ? { id: favoriteArtist.id, name: favoriteArtist.name, picture: favoriteArtist.picture }
                  : null
              }
            />
            <label>
              Nombre de titres
              <select name="nombre" defaultValue={favoriteCount} className="select">
                {[4, 5, 6].map((number) => (
                  <option key={number} value={number}>{number}</option>
                ))}
              </select>
            </label>
          </>
        ) : (
          <>
            <label>
              Thème
              <select name="theme" defaultValue={theme} className="select">
                {THEMES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Pays {"(pour « Top d'un pays »)"}
              <select name="pays" defaultValue={country?.id ?? ""} className="select">
                {!countries.some((c) => c.name === "France" && studioCountryLabel(c) === "France") && (
                  <option value="">France</option>
                )}
                {countries.map((c) => (
                  <option key={c.id} value={c.id}>
                    {studioCountryLabel(c)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Type
              <select name="type" defaultValue={kind} className="select">
                <option value="albums">Albums</option>
                <option value="titres">Titres</option>
                {["pays", "monde"].includes(theme) && <option value="artistes">Artistes</option>}
              </select>
            </label>
            <label>
              Nombre {"(carrousel)"}
              <select name="nombre" defaultValue={count} className="select">
                <option value="5">5</option>
                <option value="10">10</option>
              </select>
            </label>
            <label>
              Couleur {"(affiche)"}
              <select name="couleur" defaultValue={color} className="select">
                <option value="pays">Selon le pays</option>
                {Object.keys(POSTER_COLORS).map((c) => (
                  <option key={c} value={c}>
                    {c[0].toUpperCase() + c.slice(1)}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {(format === "affiche" || isVideo || isRatingQuestion || isArtistFavorites) && (
          <label>
            Langue {"(affiche / vidéo / question)"}
            <select name="langue" defaultValue={requestedLocale} className="select">
              <option value="">{isRatingQuestion || isArtistFavorites ? "Français" : "Automatique selon le pays"}</option>
              {STUDIO_LOCALES.map((locale) => (
                <option key={locale.id} value={locale.id}>
                  {locale.label}
                </option>
              ))}
            </select>
          </label>
        )}
        <button className="btn">Préparer</button>
      </form>

      <div className="studio-head">
        <h2 className="section-title" style={{ margin: 0 }}>
          {heading}
        </h2>
        {theme === "hasard" && (
          <Link href={`/studio?${remix}`} className="more-link">
            Mélanger à nouveau <Icon name="refresh" size={16} />
          </Link>
        )}
      </div>

      {items.length ? (
        isRatingQuestion || isArtistFavorites ? (
          <StudioSlides slides={slides} caption={caption} poster />
        ) : isVideo ? (
          <StudioVideo
            key={`${format}-${kind}-${captionLocale}-${videoItems.map((i) => i.id).join()}`}
            mode={format === "video-duel" ? "duel" : "note"}
            items={videoItems}
            kind={kind}
            locale={captionLocale}
            defaultHook={defaultHook}
            defaultDuelCategory={duelLabels.category}
            defaultDuelQuestion={duelLabels.question}
            defaultDuelVote={duelLabels.vote}
            site={siteLabel}
            tags={videoTags.split(" ").join("  ")}
            caption={videoCaption}
          />
        ) : (
          <StudioSlides slides={slides} caption={caption} poster={format === "affiche"} />
        )
      ) : (
        <div className="empty">
          {isRatingQuestion
            ? "Recherche puis sélectionne un album, un titre ou un artiste pour préparer l’affiche."
            : isArtistFavorites
              ? favoriteArtist
                ? "Deezer ne fournit pas assez de titres populaires pour créer une grille avec cet artiste."
                : "Recherche puis sélectionne un artiste pour préparer la grille de titres."
            : "Rien à montrer pour ce choix (Deezer ne répond pas ou personne n&apos;a encore noté)."}
        </div>
      )}
    </div>
  );
}
