import "server-only";
import { deezerAt } from "./images";
import { cut, OG, OgBrand, ogImage, siteLabel } from "./og";
import { POSTER_COLORS, type PosterColor, type StudioItem, type StudioPoster } from "./studio";

// Affiche « Top 10 » du Studio TikTok : une seule image 1080 × 1350 (format 4:5, celui
// des carrousels photo de TikTok et d'Instagram), avec deux colonnes de 5 : rang,
// pochette, titre et artiste. Fond uni (noir sauf choix contraire), logo Pépite en bas.
//
// Règles du moteur d'images (Satori), sinon l'image entière plante :
//   - une <div> qui a plusieurs enfants doit avoir display: flex. Le texte est donc
//     toujours passé en une seule chaîne (`${rank}.` et pas {rank}.) ;
//   - une image qui ne se charge pas fait tout échouer : on télécharge les pochettes
//     nous-mêmes avant, avec un délai maximum, et on met une case vide à la place.
export const POSTER_SIZE = { width: 1080, height: 1350 };

async function fetchWithTimeout(url: string, ms: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { signal: controller.signal, cache: "force-cache" });
  } finally {
    clearTimeout(timer);
  }
}

// Pochette en « data: » (déjà téléchargée), ou null si Deezer ne la donne pas à temps.
async function coverData(url: string): Promise<string | null> {
  if (!url) return null;
  for (const candidate of [deezerAt(url, 500), url]) {
    try {
      const res = await fetchWithTimeout(candidate, 4000);
      const type = res.headers.get("content-type") ?? "";
      if (!res.ok || !type.startsWith("image/")) continue;
      // Satori ne lit que JPEG, PNG et GIF (pas le WebP).
      if (!/jpe?g|png|gif/.test(type)) continue;
      return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
    } catch {
      // On essaie l'adresse suivante, puis on abandonne.
    }
  }
  console.error(`Studio affiche : pochette indisponible ${url}`);
  return null;
}

// color : une couleur de POSTER_COLORS, ou « pays » pour celle du drapeau. Noir sinon.
export async function renderStudioPoster(items: StudioItem[], poster: StudioPoster, color?: string) {
  const name =
    color === "pays" ? poster.color : color && Object.hasOwn(POSTER_COLORS, color) ? (color as PosterColor) : "noir";
  // Le vert du logo ne se lit bien que sur le noir ; ailleurs, tout reste blanc.
  const accent = name === "noir" ? OG.green : "#FFFFFF";
  const soft = name === "noir" ? OG.soft : "rgba(255,255,255,.82)";
  const list = items.slice(0, 10);
  const isArtist = list[0]?.kind === "artiste";
  const rows = list.map((item, i) => ({
    rank: `${i + 1}`,
    title: cut(item.title, 30),
    artist: isArtist ? "" : cut(item.artist, 34),
    cover: item.cover,
  }));
  const covers = await Promise.all(rows.map((r) => coverData(r.cover)));

  // Taille du texte du haut réduite pour les titres longs (« TOP 10 ARTISTES »,
  // « RÉPUBLIQUE DÉMOCRATIQUE DU CONGO »), pour tenir sur 960 px de large.
  const fit = (text: string, max: number) => Math.min(max, Math.floor(960 / (Math.max(text.length, 1) * 0.54)));
  const display = (fontSize: number) => ({ display: "flex", fontFamily: "Display", fontWeight: 800, fontSize, lineHeight: 1 });
  const COVER = 166;
  const column = (from: number) => (
    <div style={{ display: "flex", flexDirection: "column", width: 466, gap: 20 }}>
      {rows.slice(from, from + 5).map((r, j) => {
        const src = covers[from + j];
        return (
          <div key={from + j} style={{ display: "flex", alignItems: "center", height: COVER }}>
            <div style={{ ...display(50), width: 62, color: accent }}>{r.rank}</div>
            {src ? (
              <img src={src} width={COVER} height={COVER} alt="" style={{ objectFit: "cover" }} />
            ) : (
              <div style={{ display: "flex", width: COVER, height: COVER, backgroundColor: "rgba(255,255,255,.12)" }} />
            )}
            <div style={{ display: "flex", flexDirection: "column", width: 466 - 62 - COVER - 18, marginLeft: 18, gap: 8 }}>
              <div style={display(36)}>{r.title}</div>
              {r.artist ? <div style={{ display: "flex", fontSize: 22, lineHeight: 1.2, color: soft }}>{r.artist}</div> : null}
            </div>
          </div>
        );
      })}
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
        padding: "54px 60px 44px",
        backgroundColor: POSTER_COLORS[name],
        color: "#FFFFFF",
        fontFamily: "Body",
        fontWeight: 500,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={display(fit(poster.title, 150))}>{poster.title}</div>
        <div style={{ ...display(fit(poster.place, 54)), color: accent }}>{poster.place}</div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        {column(0)}
        {rows.length > 5 ? column(5) : <div style={{ display: "flex", width: 466 }} />}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <OgBrand size={46} />
        <div style={{ display: "flex", fontSize: 24, color: soft }}>{`${poster.footer} · ${siteLabel}`}</div>
      </div>
    </div>,
    { ...POSTER_SIZE, headers: { "Cache-Control": "private, max-age=86400" } },
    {
      display: `${poster.title}${poster.place}0123456789${rows.map((r) => r.title).join("")}`,
      body: `${poster.footer} · ${siteLabel}${rows.map((r) => r.artist).join("")}`,
    },
  );
}
