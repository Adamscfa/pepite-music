import Link from "next/link";
import { getCurrentProfile, type Review } from "@/lib/data";
import { timeAgo } from "@/lib/format";
import { getLocale } from "@/lib/server-locale";
import { t, type Locale } from "@/lib/i18n";
import Avatar from "./Avatar";
import Cover from "./Cover";
import DemoBadge from "./DemoBadge";
import Icon from "./Icon";
import LikeButton from "./LikeButton";
import ReviewPreviewButton from "./ReviewPreviewButton";
import PostMenu, { type MenuReview } from "./PostMenu";
import SaveReviewButton from "./SaveReviewButton";
import ShareButton from "./ShareButton";
import Stars from "./Stars";
import {
  ReviewCommentsDisclosure,
  ReviewCommentsPanel,
  ReviewCommentsToggle,
} from "./ReviewCommentsDisclosure";

// Ce que le menu « ⋯ » a besoin de savoir sur la publication.
export const menuReview = (r: Review): MenuReview => ({
  id: r.id,
  user_id: r.user_id,
  title: r.track_title ?? r.album_title,
  rating: r.rating,
  heart: r.heart,
  body: r.body,
  commentsOff: Boolean(r.comments_off),
  following: r.following,
  profile: r.profile,
});

// Au-delà, l'avis est coupé à 3 lignes avec « Voir plus » ; en dessous, il s'affiche en entier.
const LONG_REVIEW = 180;
const isLong = (body: string) => body.length > LONG_REVIEW || body.split("\n").length > 3;

// Carte éditoriale du fil : auteur, pochette, contexte musical, avis et actions.
export default async function ReviewCard({
  review,
  canLike,
  withComments = false,
}: {
  review: Review;
  canLike: boolean;
  withComments?: boolean;
}) {
  const [me, locale] = await Promise.all([getCurrentProfile(), getLocale()]);
  const album = `/album/${review.album_id}`;
  const target = review.track_id ? `/titre/${review.track_id}` : album;
  const title = review.track_title ?? review.album_title;

  return (
    <article className="post">
      <header className="post-head">
        <Link href={`/profil/${review.profile.username}`} className="post-author">
          <Avatar user={review.profile} />
          <span>
            <b>
              {review.profile.display_name} <DemoBadge show={review.profile.is_demo} />
            </b>
            <small>
              {timeAgo(review.updated_at, locale)} ·{" "}
              {t(locale, review.track_id ? "reviewedTrack" : "reviewedAlbum")}
            </small>
          </span>
        </Link>
        <PostMenu review={menuReview(review)} meId={me?.id ?? null} locale={locale} />
      </header>

      <div className="post-body">
        <Link href={target} aria-label={title} className="post-cover">
          <Cover src={review.cover_url} size="l" />
        </Link>
        <div className="post-text">
          <span className="kind">{t(locale, review.track_id ? "trackLabel" : "albumLabel")}</span>
          <Link href={target} className="link">
            <h3>{title}</h3>
          </Link>
          <div className="artist">
            {review.artist_name}
            {review.track_id ? (
              <>
                {" · "}
                <Link href={album} className="link-under">
                  {review.album_title}
                </Link>
              </>
            ) : (
              review.release_year && ` · ${review.release_year}`
            )}
          </div>
          <Stars value={review.rating} heart={review.heart} />
          <ReviewPreviewButton
            type={review.track_id ? "track" : "album"}
            id={review.track_id ?? review.album_id}
            locale={locale}
            title={review.track_title ?? review.album_title}
          />
          {review.body &&
            (isLong(review.body) ? (
              <details className="post-caption">
                <summary>{review.body}</summary>
              </details>
            ) : (
              <p className="post-caption-short">{review.body}</p>
            ))}
        </div>
      </div>

      {withComments ? (
        <ReviewCommentsDisclosure>
          <ReviewMeta review={review} canLike={canLike} canSave={Boolean(me)} locale={locale} inlineComments />
          <ReviewCommentsPanel
            id={`review-comments-${review.id}`}
            reviewId={review.id}
            count={review.comments}
            authorId={review.user_id}
            me={me ? { username: me.username, display_name: me.display_name, avatar_url: me.avatar_url } : null}
            meId={me?.id ?? null}
            closed={Boolean(review.comments_off)}
          />
        </ReviewCommentsDisclosure>
      ) : (
        <ReviewMeta review={review} canLike={canLike} canSave={Boolean(me)} locale={locale} />
      )}
    </article>
  );
}

// Barre d’actions : interactions existantes conservées.
export function ReviewMeta({
  review,
  canLike,
  canSave,
  locale,
  inlineComments = false,
}: {
  review: Review;
  canLike: boolean;
  canSave: boolean;
  locale: Locale;
  inlineComments?: boolean;
}) {
  const page = `/avis/${review.id}`;
  return (
    <div className="post-actions">
      <LikeButton reviewId={review.id} likes={review.likes} liked={review.liked} canLike={canLike} />
      {inlineComments ? (
        <ReviewCommentsToggle
          count={review.comments}
          label={`${t(locale, "commentActionLabel")}: ${review.comments}`}
          panelId={`review-comments-${review.id}`}
        />
      ) : (
        <Link
          href={`${page}#commentaires`}
          className="action"
          aria-label={`${t(locale, "commentActionLabel")}: ${review.comments}`}
          title={`${t(locale, "commentActionLabel")}: ${review.comments}`}
        >
          <Icon name="comment" size={22} />
          <span className="action-count">{review.comments}</span>
        </Link>
      )}
      <ShareButton
        title={review.track_title ?? review.album_title}
        path={page}
        imagePath={`${page}/story`}
        compact
      />
      <SaveReviewButton reviewId={review.id} saved={review.saved} canSave={canSave} />
    </div>
  );
}
