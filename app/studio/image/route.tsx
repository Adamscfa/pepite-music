import type { ReactNode } from "react";
import { getCurrentProfile } from "@/lib/data";
import { getAlbum, getArtist, getArtistTopTracks, getTrack } from "@/lib/deezer";
import { cut, OG, OgBrand, ogImage, siteLabel, titleSize } from "@/lib/og";
import {
  getStudio,
  isStudioCaptionLocale,
  THEMES,
  type StudioKind,
  type StudioTheme,
} from "@/lib/studio";
import { renderStudioPoster } from "@/lib/studio-poster";

// Une image du Studio TikTok (1080 × 1920, format vertical) :
//   s=intro : titre de la série et 4 pochettes ;
//   s=item  : une pochette avec son rang ;
//   s=fin   : « Lien en bio » ;
//   s=rating, s=artist-favorites : questions à poser (1080 × 1350) ;
//   s=affiche : l'affiche Top 10 (1080 × 1350), voir lib/studio-poster.tsx.
// Couleurs et polices : lib/og.tsx, les mêmes que les images de partage.
// Le navigateur garde l'image une journée : « Enregistrer » reprend celles déjà affichées
// au lieu de tout refabriquer. Le CDN peut aussi garder chaque URL un jour. Après un
// changement de style, augmenter STUDIO_IMAGE_VERSION (lib/studio.ts).
const SIZE = {
  width: 1080,
  height: 1920,
  headers: {
    "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
  },
};

async function lookup(kind: string, id: number) {
  if (kind === "artiste") {
    const artist = await getArtist(id);
    return artist ? { title: artist.name, artist: artist.name, sub: "Artiste", cover: artist.picture } : null;
  }
  if (kind === "titre") {
    const t = await getTrack(id);
    return t ? { title: t.title, artist: t.artist, sub: t.albumTitle, cover: t.cover } : null;
  }
  const a = await getAlbum(id);
  return a ? { title: a.title, artist: a.artist, sub: a.year ? String(a.year) : "", cover: a.cover } : null;
}

const big = (url: string, px = 1000) => url.replace(/\/\d+x\d+-/, `/${px}x${px}-`);

const display = (fontSize: number) => ({ fontFamily: "Display", fontWeight: 800, fontSize, lineHeight: 1 });

// Contour d'une étoile vide, à remplir par la personne qui regarde.
function EmptyStars({ size, color }: { size: number; color: string }) {
  return (
    <div style={{ display: "flex", gap: Math.round(size / 6) }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} width={size} height={size} viewBox="0 0 24 24">
          <path
            d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z"
            fill="none"
            stroke={color}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </div>
  );
}

// Fond uni des images verticales. Zone sûre de TikTok : en haut la barre de recherche, en
// bas le texte de la publication, à droite les boutons (j'aime, commentaires…). On n'y met
// rien, donc il reste 820 px de large.
function Frame({ green = false, children }: { green?: boolean; children: ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "250px 190px 500px 70px",
        background: green ? OG.green : OG.black,
        color: green ? OG.ink : "#FFFFFF",
        fontFamily: "Body",
        fontWeight: 500,
      }}
    >
      {children}
    </div>
  );
}

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const slide = q.get("s");
  const me = await getCurrentProfile();
  if (!me?.is_admin) return new Response("Réservé aux admins", { status: 404 });

  if (slide === "rating") {
    const rawKind = q.get("k");
    const kind = rawKind === "titre" || rawKind === "artiste" ? rawKind : rawKind === "album" ? "album" : null;
    const id = Number(q.get("id"));
    if (!kind || !Number.isSafeInteger(id) || id <= 0) return new Response("Choix invalide", { status: 400 });
    const rawLocale = q.get("langue") ?? "";
    const locale = isStudioCaptionLocale(rawLocale) ? rawLocale : "fr";
    const item = await lookup(kind, id);
    if (!item?.cover) return new Response("Élément introuvable", { status: 404 });
    const copy = {
      fr: { ask: "Et toi, tu lui donnes", rating: "combien sur 5 étoiles ?" },
      en: { ask: "What rating would", rating: "you give it out of 5?" },
      es: { ask: "¿Qué nota le pondrías", rating: "del 1 al 5?" },
    }[locale];
    const title = cut(item.title, 48);
    const subtitle = kind === "artiste" ? "" : cut(item.artist, 58);
    return ogImage(
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: OG.black, color: "#FFFFFF", fontFamily: "Body", fontWeight: 500 }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between", padding: "44px 60px 36px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <OgBrand size={50} />
            <div style={{ fontSize: 28, color: OG.soft }}>{siteLabel}</div>
          </div>
          <img src={big(item.cover)} width={700} height={700} style={{ objectFit: "cover" }} alt="" />
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={display(titleSize(title, 960, [96, 76, 60]))}>{title}</div>
            {subtitle ? <div style={{ fontSize: 34, color: OG.soft }}>{subtitle}</div> : null}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 220, padding: "0 60px", background: OG.green, color: OG.ink }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={display(62)}>{copy.ask}</div>
            <div style={display(62)}>{copy.rating}</div>
          </div>
          <EmptyStars size={68} color={OG.ink} />
        </div>
      </div>,
      { ...SIZE, height: 1350 },
      { display: `${title}${copy.ask}${copy.rating}`, body: `${subtitle}${siteLabel}` },
    );
  }

  if (slide === "artist-favorites") {
    const id = Number(q.get("id"));
    const count = Number(q.get("count"));
    if (!Number.isSafeInteger(id) || id <= 0 || ![4, 5, 6].includes(count)) {
      return new Response("Choix invalide", { status: 400 });
    }
    const rawLocale = q.get("langue") ?? "";
    const locale = isStudioCaptionLocale(rawLocale) ? rawLocale : "fr";
    const [artist, tracks] = await Promise.all([getArtist(id), getArtistTopTracks(id, count)]);
    if (!artist || tracks.length < 4) return new Response("Pas assez de titres pour créer la grille", { status: 404 });
    const name = cut(artist.name, 28);
    const copy = {
      fr: { first: "Ton titre préféré", second: `de ${name} ?`, footer: "Ton choix en commentaire" },
      en: { first: "Your favorite song", second: `by ${name}?`, footer: "Tell us in the comments" },
      es: { first: "¿Tu canción favorita", second: `de ${name}?`, footer: "Cuéntanos en comentarios" },
    }[locale];
    const cards = tracks.map((track) => ({ id: track.id, cover: track.cover, title: cut(track.title, 34), artist: cut(track.artist, 26) }));
    const row = (from: number, to: number) => (
      <div style={{ display: "flex", gap: 30 }}>
        {cards.slice(from, to).map((track, offset) => (
          <div key={track.id} style={{ display: "flex", flexDirection: "column", width: 300, height: 424 }}>
            <div style={{ position: "relative", display: "flex", width: 300, height: 300 }}>
              <img src={big(track.cover, 500)} width={300} height={300} style={{ objectFit: "cover" }} alt="" />
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 58,
                  height: 58,
                  background: OG.green,
                  color: OG.ink,
                  ...display(42),
                }}
              >
                {`${from + offset + 1}`}
              </div>
            </div>
            <div style={{ marginTop: 14, ...display(34) }}>{track.title}</div>
            <div style={{ marginTop: 6, fontSize: 22, color: OG.soft }}>{track.artist}</div>
          </div>
        ))}
      </div>
    );
    return ogImage(
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "48px 60px 44px",
          background: OG.black,
          color: "#FFFFFF",
          fontFamily: "Body",
          fontWeight: 500,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={display(100)}>{copy.first}</div>
          <div style={{ ...display(titleSize(copy.second, 960, [100, 72, 72])), color: OG.green }}>{copy.second}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {row(0, 3)}
          {row(3, cards.length)}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <OgBrand size={46} />
          <div style={{ fontSize: 28, color: OG.soft }}>{copy.footer}</div>
        </div>
      </div>,
      { ...SIZE, height: 1350, headers: { "Cache-Control": "private, max-age=86400" } },
      {
        display: `${copy.first}${copy.second}0123456789${cards.map((c) => c.title).join("")}`,
        body: `${copy.footer}${cards.map((c) => c.artist).join("")}`,
      },
    );
  }

  if (slide === "affiche") {
    // Mêmes réglages que la page Studio : on refait la liste ici (le classement Deezer
    // est gardé une heure, donc c'est la même).
    const theme = (THEMES.find((t) => t.id === q.get("theme"))?.id ?? "pays") as StudioTheme;
    const rawType = q.get("type");
    const type: StudioKind =
      theme === "notes" || theme === "sorties"
        ? "albums"
        : rawType === "titres" || rawType === "artistes"
          ? rawType
          : "albums";
    const rawLocale = q.get("langue") ?? "";
    const { items, poster } = await getStudio({
      theme,
      kind: type,
      countryId: Number(q.get("pays")) || -1,
      count: 10,
      seed: Number(q.get("graine")) || 1,
      ...(isStudioCaptionLocale(rawLocale) ? { locale: rawLocale } : {}),
    });
    if (!items.length) return new Response("Rien à afficher", { status: 404 });
    try {
      return await renderStudioPoster(items, poster, q.get("couleur") ?? undefined);
    } catch (error) {
      console.error("Studio affiche : rendu impossible", error);
      return new Response("Affiche impossible à préparer", { status: 500 });
    }
  }

  const requestedKind = q.get("k");
  const kind = requestedKind === "titre" || requestedKind === "artiste" ? requestedKind : "album";

  if (slide === "intro") {
    const ids = (q.get("c") ?? "")
      .split(",")
      .map(Number)
      .filter(Boolean)
      .slice(0, 4);
    const found = (await Promise.all(ids.map((id) => lookup(kind, id)))).filter((x) => x && x.cover);
    const heading = cut(q.get("h") ?? "", 90);
    return ogImage(
      <Frame>
        <OgBrand size={62} />
        <div style={{ display: "flex", flexWrap: "wrap", width: 700 }}>
          {found.map((f, i) => (
            <img key={i} src={big(f!.cover, 500)} width={350} height={350} style={{ objectFit: "cover" }} alt="" />
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={display(titleSize(heading, 820, [140, 104, 76]))}>{heading}</div>
          <div style={{ fontSize: 38, color: OG.green }}>Fais défiler</div>
        </div>
      </Frame>,
      SIZE,
      { display: heading, body: "Fais défiler" },
    );
  }

  if (slide === "fin") {
    const title = "Et toi, tu leur mets combien d’étoiles ?";
    const body = "Note tes albums, donne ton avis et découvre ce que la communauté écoute.";
    const link = "Lien en bio";
    return ogImage(
      <Frame green>
        <div style={display(90)}>Pépite</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
          <div style={display(148)}>{title}</div>
          <EmptyStars size={104} color={OG.ink} />
          <div style={{ fontSize: 42, lineHeight: 1.3 }}>{body}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
          <div style={{ display: "flex", padding: "24px 44px", background: OG.black, color: "#FFFFFF", ...display(64) }}>{link}</div>
          <div style={{ fontSize: 34 }}>{siteLabel}</div>
        </div>
      </Frame>,
      SIZE,
      { display: `${title}${link}`, body: `${body}${siteLabel}` },
    );
  }

  const item = slide === "item" ? await lookup(kind, Number(q.get("id"))) : null;
  if (!item) return new Response("Introuvable", { status: 404 });
  const rank = Number(q.get("n")) || 0;
  const title = cut(item.title, 60);
  const sub = cut(kind === "artiste" ? "" : item.sub ? `${item.artist} · ${item.sub}` : item.artist, 70);
  const note = "Note-le sur Pépite Music · lien en bio";
  return ogImage(
    <Frame>
      <OgBrand size={62} />
      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        <div style={{ display: "flex", position: "relative", width: 720, height: 720 }}>
          <img src={big(item.cover)} width={720} height={720} style={{ objectFit: "cover" }} alt="" />
          {rank > 0 ? (
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 150,
                height: 150,
                background: OG.green,
                color: OG.ink,
                ...display(112),
              }}
            >
              {`${rank}`}
            </div>
          ) : null}
        </div>
        <div style={display(titleSize(title, 820, [124, 88, 66]))}>{title}</div>
        {sub ? <div style={{ fontSize: 40, lineHeight: 1.2, color: OG.soft }}>{sub}</div> : null}
      </div>
      <div style={{ fontSize: 34, color: OG.green }}>{note}</div>
    </Frame>,
    SIZE,
    { display: `${title}0123456789`, body: `${sub}${note}` },
  );
}
