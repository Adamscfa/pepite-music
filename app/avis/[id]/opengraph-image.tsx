import { getReview } from "@/lib/data";
import { cut, OgCard, OgHeart, ogCardSize, ogImage, OgStars } from "@/lib/og";

export const size = ogCardSize;
export const contentType = "image/png";
export const alt = "Un avis sur Pépite Music";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const review = await getReview(Number((await params).id));
  if (!review) {
    const title = "Avis introuvable";
    const subtitle = "Note et critique tes albums sur Pépite Music";
    return ogImage(<OgCard title={title} subtitle={subtitle} />, size, { display: title, body: subtitle });
  }

  const title = cut(review.track_title ?? review.album_title, 60);
  const subtitle = cut(review.track_title ? `${review.artist_name} · ${review.album_title}` : review.artist_name, 60);
  const author = `${cut(review.profile.display_name, 28)} a noté`;
  const body = review.body ? `« ${cut(review.body, 130)} »` : "";

  return ogImage(
    <OgCard cover={review.cover_url} kicker={author} title={title} subtitle={subtitle} compact={Boolean(body)}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <OgStars value={review.rating} size={30} />
        {review.heart ? <OgHeart size={30} /> : null}
      </div>
      {body ? <div style={{ fontSize: 17, lineHeight: 1.35 }}>{body}</div> : null}
    </OgCard>,
    size,
    { display: title, body: `${subtitle}${body}${author}` },
  );
}
