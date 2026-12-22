import { OG, OgBrand, ogImage, ogSize, siteLabel } from "@/lib/og";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "Pépite Music : la musique ivoirienne, notée par ceux qui l’écoutent";

const TITLE = "La musique ivoirienne, notée par ceux qui l’écoutent";
const TEXT = "Coupé-décalé, zouglou, rap ivoire : donne ta note et lis celles des autres.";

export default async function Image() {
  return ogImage(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: OG.green, color: OG.ink, fontFamily: "Body", fontWeight: 500 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 136, padding: "0 64px", background: OG.black }}>
        <OgBrand size={62} />
        <div style={{ fontSize: 28, color: OG.soft }}>{siteLabel}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", flex: 1, gap: 26, padding: "0 64px" }}>
        <div style={{ fontFamily: "Display", fontWeight: 800, fontSize: 106, lineHeight: 0.95, maxWidth: 1072 }}>{TITLE}</div>
        <div style={{ fontSize: 34 }}>{TEXT}</div>
      </div>
    </div>,
    size,
    { display: TITLE, body: `${TEXT}${siteLabel}` },
  );
}
