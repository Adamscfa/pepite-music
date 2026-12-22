import { ImageResponse } from "next/og";
import { Fragment, isValidElement, type ReactElement, type ReactNode } from "react";
import { getCurrentProfile } from "@/lib/data";
import { getAlbum, getArtist, getArtistTopTracks, getTrack } from "@/lib/deezer";
import { logoDataUri, siteLabel } from "@/lib/og";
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
//   s=affiche : l'affiche Top 10 (1080 × 1350), voir lib/studio-poster.tsx.
// Le navigateur garde l'image une journée : « Enregistrer » reprend celles déjà affichées
// au lieu de tout refabriquer. Le CDN peut aussi garder chaque URL un jour.
const SIZE = {
  width: 1080,
  height: 1920,
  headers: {
    "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
  },
};
const BG = "linear-gradient(180deg, #0B1410 0%, #123326 55%, #2E9E6B 100%)";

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

// Police Inter en gras (sinon le texte reste fin) : chargée chez Google Fonts, seulement
// les lettres utilisées, puis gardée en mémoire.
async function font(weight: number, text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch(`https://fonts.googleapis.com/css2?family=Inter:wght@${weight}&text=${encodeURIComponent(text)}`, {
        cache: "force-cache",
      })
    ).text();
    const url = css.match(/src: url\((.+?)\) format/)?.[1];
    return url ? await (await fetch(url, { cache: "force-cache" })).arrayBuffer() : null;
  } catch {
    return null;
  }
}

async function options(text: string) {
  const [bold, medium] = await Promise.all([font(800, text), font(500, text)]);
  const fonts = [
    ...(bold ? [{ name: "Inter", data: bold, weight: 800 as const, style: "normal" as const }] : []),
    ...(medium ? [{ name: "Inter", data: medium, weight: 500 as const, style: "normal" as const }] : []),
  ];
  return fonts.length ? { ...SIZE, fonts } : SIZE;
}

const big = (url: string, px = 1000) => url.replace(/\/\d+x\d+-/, `/${px}x${px}-`);
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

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
    const [logo, item] = await Promise.all([logoDataUri(), lookup(kind, id)]);
    if (!item?.cover) return new Response("Élément introuvable", { status: 404 });
    const copy = {
      fr: { ask: "ET TOI, TU LUI DONNES", rating: "COMBIEN SUR 5 ÉTOILES ?", label: "À TOI DE NOTER" },
      en: { ask: "WHAT RATING WOULD", rating: "YOU GIVE IT OUT OF 5?", label: "YOUR TURN TO RATE" },
      es: { ask: "¿QUÉ NOTA LE PONDRÍAS?", rating: "DEL 1 AL 5?", label: "TE TOCA PUNTUAR" },
    }[locale];
    const title = cut(item.title, 48);
    const subtitle = cut(item.artist, 58);
    const prompt = `${copy.ask} ${copy.rating} ☆☆☆☆☆ ${title} ${subtitle} ${copy.label} Pépite`;
    return new ImageResponse(
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "58px 76px",
          backgroundImage: "linear-gradient(180deg, #0B1410 0%, #123326 56%, #2E9E6B 100%)",
          color: "#FFFFFF",
          fontFamily: "Inter",
          fontWeight: 500,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 36, fontWeight: 800 }}>
          <img src={logo} width={78} height={54} alt="" />
          Pépite
        </div>
        <img
          src={big(item.cover)}
          width={690}
          height={690}
          style={{ borderRadius: 28, boxShadow: "0 30px 80px rgba(0,0,0,.5)" }}
          alt=""
        />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, textAlign: "center" }}>
          <div style={{ fontSize: 48, fontWeight: 800, lineHeight: 1.1, maxWidth: 900 }}>{title}</div>
          <div style={{ fontSize: 30, color: "#D8F3E6" }}>{subtitle}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <div style={{ fontSize: 38, fontWeight: 800, textAlign: "center" }}>{copy.ask}</div>
          <div style={{ fontSize: 38, fontWeight: 800, textAlign: "center" }}>{copy.rating}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 18, color: "#FFC531", fontSize: 82 }}>
            ☆ ☆ ☆ ☆ ☆
          </div>
        </div>
        <div style={{ fontSize: 24, color: "#D8F3E6" }}>{siteLabel}</div>
      </div>,
      {
        ...await options(prompt),
        width: 1080,
        height: 1350,
      },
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
    const [artist, tracks, logo] = await Promise.all([
      getArtist(id),
      getArtistTopTracks(id, count),
      logoDataUri(),
    ]);
    if (!artist || tracks.length < 4) return new Response("Pas assez de titres pour créer la grille", { status: 404 });
    const title = cut(artist.name, 28);
    const copy = {
      fr: { first: "TON TITRE PRÉFÉRÉ", prefix: "DE", footer: "TON CHOIX EN COMMENTAIRE" },
      en: { first: "YOUR FAVORITE SONG", prefix: "BY", footer: "TELL US IN THE COMMENTS" },
      es: { first: "¿TU CANCIÓN FAVORITA", prefix: "DE", footer: "CUÉNTANOS EN COMENTARIOS" },
    }[locale];
    const footer = `${copy.footer} · ${siteLabel}`;
    const allText = [copy.first, copy.prefix, title, footer, "Pépite", ...tracks.flatMap((track) => [track.title, track.artist])].join(" ");
    const [bold, medium] = await Promise.all([font(800, allText), font(500, allText)]);
    const fonts = [
      ...(bold ? [{ name: "Inter", data: bold, weight: 800 as const, style: "normal" as const }] : []),
      ...(medium ? [{ name: "Inter", data: medium, weight: 500 as const, style: "normal" as const }] : []),
    ];
    const favoriteCards = (from: number, to: number, centered = false) => (
      <div
        style={{
          display: "flex",
          justifyContent: centered ? "center" : "space-between",
          width: "100%",
          gap: 20,
          marginTop: from ? 18 : 0,
        }}
      >
        {tracks.slice(from, to).map((track, offset) => {
          const index = from + offset;
          return (
            <div
              key={track.id}
              style={{
                display: "flex",
                flexDirection: "column",
                width: 300,
                height: 414,
                padding: 16,
                backgroundColor: "#181818",
                borderRadius: 16,
              }}
            >
              <div style={{ position: "relative", display: "flex", width: 268, height: 268 }}>
                <img
                  src={big(track.cover, 500)}
                  width={268}
                  height={268}
                  style={{ objectFit: "cover", borderRadius: 10 }}
                  alt=""
                />
                <div
                  style={{
                    position: "absolute",
                    top: 12,
                    left: 12,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 42,
                    height: 42,
                    borderRadius: 24,
                    backgroundColor: "#1ED760",
                    color: "#101010",
                    fontSize: 23,
                    fontWeight: 800,
                  }}
                >
                  {index + 1}
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  marginTop: 16,
                  fontSize: 27,
                  lineHeight: 1.16,
                  height: 64,
                  fontWeight: 800,
                  overflow: "hidden",
                }}
              >
                {cut(track.title, 38)}
              </div>
              <div
                style={{
                  display: "flex",
                  marginTop: 4,
                  color: "#B3B3B3",
                  fontSize: 20,
                  lineHeight: 1.2,
                }}
              >
                {cut(track.artist, 34)}
              </div>
            </div>
          );
        })}
      </div>
    );
    return new ImageResponse(
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "48px 50px 38px",
          backgroundColor: "#121212",
          color: "#FFFFFF",
          fontFamily: "Inter",
          fontWeight: 500,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 980, height: 1264 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", width: "100%" }}>
            <div
              style={{
                display: "flex",
                color: "#1ED760",
                fontSize: 22,
                lineHeight: 1,
                fontWeight: 800,
                letterSpacing: 3,
              }}
            >
              {locale === "fr" ? "LES PLUS ÉCOUTÉS" : locale === "es" ? "LOS MÁS ESCUCHADOS" : "MOST PLAYED"}
            </div>
            <div style={{ display: "flex", marginTop: 14, fontSize: 64, lineHeight: 1, fontWeight: 800 }}>
              {copy.first}
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-start",
                gap: 10,
                marginTop: 10,
                fontSize: 46,
                lineHeight: 1.05,
                fontWeight: 800,
              }}
            >
              <span>{copy.prefix}</span>
              <span style={{ color: "#1ED760" }}>{title}</span>
              <span>?</span>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", width: "100%", marginTop: 34 }}>
            {favoriteCards(0, 3)}
            {favoriteCards(3, tracks.length, tracks.length - 3 < 3)}
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "flex-end",
              flexGrow: 1,
              gap: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 32, fontWeight: 800 }}>
              <img src={logo} width={58} height={40} alt="" />
              <div style={{ display: "flex" }}>
                P<span style={{ color: "#1ED760" }}>é</span>pite
              </div>
            </div>
            <div style={{ display: "flex", fontSize: 20, color: "#B3B3B3" }}>{footer}</div>
          </div>
        </div>
      </div>,
      {
        ...SIZE,
        ...(fonts.length ? { fonts } : {}),
        width: 1080,
        height: 1350,
        headers: { "Cache-Control": "private, max-age=86400" },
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
  // Tout en même temps : vérifier qu'on est admin, lire le logo, chercher l'album chez Deezer.
  const [logo, item] = await Promise.all([
    logoDataUri(),
    slide === "item" ? lookup(kind, Number(q.get("id"))) : Promise.resolve(null),
  ]);

  const brand = (
    <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 40, fontWeight: 800 }}>
      <img src={logo} width={84} height={58} alt="" />
      Pépite
    </div>
  );
  // Le moteur d'images ne comprend pas les <>…</> : il les met en ligne au lieu de les
  // empiler. On sort donc leur contenu pour le poser directement dans la colonne.
  const frame = (content: ReactNode, justify = "space-between") => {
    const children =
      isValidElement(content) && content.type === Fragment
        ? (content as ReactElement<{ children: ReactNode }>).props.children
        : content;
    return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: justify,
        // Zone sûre de TikTok : en haut la barre de recherche, en bas le texte de la
        // publication, à droite les boutons (j'aime, commentaires…). On n'y met rien.
        padding: "250px 190px 500px 70px",
        backgroundImage: BG,
        color: "#FFFFFF",
        fontFamily: "Inter",
        fontWeight: 500,
      }}
    >
      {children}
    </div>
    );
  };

  if (slide === "intro") {
    const ids = (q.get("c") ?? "")
      .split(",")
      .map(Number)
      .filter(Boolean)
      .slice(0, 4);
    const found = (await Promise.all(ids.map((id) => lookup(kind, id)))).filter((x) => x && x.cover);
    const heading = cut(q.get("h") ?? "", 90);
    return new ImageResponse(
      frame(
        <>
          {brand}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 20, width: 680, justifyContent: "center" }}>
            {found.map((f, i) => (
              <img key={i} src={big(f!.cover, 500)} width={330} height={330} style={{ borderRadius: 20 }} alt="" />
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
            <div style={{ fontSize: 66, fontWeight: 800, textAlign: "center", lineHeight: 1.1 }}>{heading}</div>
            <div style={{ fontSize: 36, color: "#D8F3E6" }}>Fais défiler →</div>
          </div>
        </>,
      ),
      await options(`Pépite${heading}Fais défiler →`),
    );
  }

  if (slide === "fin") {
    return new ImageResponse(
      frame(
        <>
          {brand}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
            <div style={{ fontSize: 74, fontWeight: 800, textAlign: "center", lineHeight: 1.1 }}>
              Et toi, tu leur mets combien d&apos;étoiles ?
            </div>
            <div style={{ fontSize: 40, color: "#D8F3E6", textAlign: "center", lineHeight: 1.3 }}>
              Note tes albums, donne ton avis et découvre ce que la communauté écoute.
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            <div
              style={{
                display: "flex",
                fontSize: 54,
                fontWeight: 800,
                background: "#FFFFFF",
                color: "#123326",
                borderRadius: 999,
                padding: "22px 52px",
              }}
            >
              Lien en bio ↑
            </div>
            <div style={{ fontSize: 32, color: "#D8F3E6" }}>{siteLabel}</div>
          </div>
        </>,
      ),
      await options(
        `Pépite Et toi, tu leur mets combien d'étoiles ? Note tes albums, donne ton avis et découvre ce que la communauté écoute. Lien en bio ↑${siteLabel}`,
      ),
    );
  }

  if (!item) return new Response("Introuvable", { status: 404 });
  const rank = Number(q.get("n")) || 0;
  const title = cut(item.title, 60);
  const sub = cut(item.sub ? `${item.artist} · ${item.sub}` : item.artist, 70);
  return new ImageResponse(
    frame(
      <>
        {brand}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <div style={{ display: "flex", position: "relative" }}>
            <img src={big(item.cover)} width={700} height={700} style={{ borderRadius: 26, boxShadow: "0 30px 80px rgba(0,0,0,.5)" }} alt="" />
            {rank > 0 && (
              <div
                style={{
                  position: "absolute",
                  top: -36,
                  left: -36,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 140,
                  height: 140,
                  borderRadius: 999,
                  background: "#FFFFFF",
                  color: "#123326",
                  fontSize: 66,
                  fontWeight: 800,
                }}
              >
                {`#${rank}`}
              </div>
            )}
          </div>
          <div style={{ fontSize: 62, fontWeight: 800, textAlign: "center", lineHeight: 1.1 }}>{title}</div>
          <div style={{ fontSize: 40, color: "#D8F3E6", textAlign: "center" }}>{sub}</div>
        </div>
        <div style={{ fontSize: 34, color: "#D8F3E6" }}>Note-le sur Pépite · lien en bio</div>
      </>,
    ),
    await options(`Pépite#${rank}${title}${sub}Note-le sur Pépite · lien en bio`),
  );
}
