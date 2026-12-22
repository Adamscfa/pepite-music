import { getReview } from "@/lib/data";
import { cut, OG, OgBrand, OgCover, OgHeart, ogImage, OgStars, siteLabel, titleSize } from "@/lib/og";

// Image verticale (format story Instagram) d'un avis : pochette bord à bord, étoiles et texte.
export async function GET(_request: Request, { params }: RouteContext<"/avis/[id]/story">) {
  const review = await getReview(Number((await params).id));
  if (!review) return new Response("Avis introuvable", { status: 404 });

  const title = cut(review.track_title ?? review.album_title, 60);
  const subtitle = cut(review.track_title ? `${review.artist_name} · ${review.album_title}` : review.artist_name, 52);
  const author = `${cut(review.profile.display_name, 24)} a noté`;
  const body = review.body ? `« ${cut(review.body, 220)} »` : "";

  return ogImage(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: OG.green, color: "#FFFFFF", fontFamily: "Body", fontWeight: 500 }}>
      <OgCover src={review.cover_url?.replace("250x250", "1000x1000")} size={1080} />
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, padding: "52px 72px 84px" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ fontSize: 36, color: OG.soft }}>{author}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <OgStars value={review.rating} size={64} />
              {review.heart ? <OgHeart size={64} /> : null}
            </div>
          </div>
          <div style={{ fontFamily: "Display", fontWeight: 800, fontSize: titleSize(title, 936, [136, 92, 72]), lineHeight: 1 }}>{title}</div>
          <div style={{ fontSize: 38, color: OG.soft }}>{subtitle}</div>
          {body ? <div style={{ fontSize: 38, lineHeight: 1.35 }}>{body}</div> : null}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <OgBrand size={54} />
          <div style={{ fontSize: 32, color: OG.soft }}>{siteLabel}</div>
        </div>
      </div>
    </div>,
    { width: 1080, height: 1920 },
    { display: title, body: `${author}${subtitle}${body}${siteLabel}` },
  );
}
