import { OG, OgBrand, ogImage, ogSize, siteLabel } from "@/lib/og";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "Pépite : note et critique les albums que tu écoutes";

const TITLE = "T’écoutes quoi en ce moment ?";
const TEXT = "Note tes albums et tes titres, et lis ce que les autres en pensent.";

export default async function Image() {
  return ogImage(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: OG.nugget, color: OG.ink, fontFamily: "Body", fontWeight: 500 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 136, padding: "0 64px", background: OG.green }}>
        <OgBrand size={62} />
        <div style={{ fontSize: 28, color: OG.soft }}>{siteLabel}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", flex: 1, gap: 26, padding: "0 64px" }}>
        <div style={{ fontFamily: "Display", fontWeight: 800, fontSize: 142, lineHeight: 0.95, maxWidth: 900 }}>{TITLE}</div>
        <div style={{ fontSize: 34 }}>{TEXT}</div>
      </div>
    </div>,
    size,
    { display: TITLE, body: `${TEXT}${siteLabel}` },
  );
}
