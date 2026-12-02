import Link from "next/link";
import { getCurrentProfile, type Review } from "@/lib/data";
import { timeAgo } from "@/lib/format";
import { getLocale } from "@/lib/server-locale";
import { t, type Locale } from "@/lib/i18n";
import Avatar from "./Avatar";
import CommentForm from "./CommentForm";
import Cover from "./Cover";
import DeleteReviewButton from "./DeleteReviewButton";
import DemoBadge from "./DemoBadge";
import MentionText from "./MentionText";
import Icon from "./Icon";
import LikeButton from "./LikeButton";
import ReportButton from "./ReportButton";
import SaveReviewButton from "./SaveReviewButton";
import ShareButton from "./ShareButton";
import Stars from "./Stars";
import {
  ReviewCommentsDisclosure,
  ReviewCommentsPanel,
  ReviewCommentsToggle,
} from "./ReviewCommentsDisclosure";

// Un avis publié : l'auteur, la pochette, la note, le texte, puis les actions.
// Dans le fil (withComments), on montre aussi les derniers commentaires et un champ pour répondre.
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
  const page = `/avis/${review.id}`;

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
        {me?.id === review.user_id ? (
          <DeleteReviewButton reviewId={review.id} locale={locale} />
        ) : me ? (
          <ReportButton reviewId={review.id} />
        ) : null}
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
          {review.body && <p>{review.body}</p>}
        </div>
      </div>

      {withComments ? (
        <ReviewCommentsDisclosure>
          <ReviewMeta review={review} canLike={canLike} canSave={Boolean(me)} locale={locale} inlineComments />
          <ReviewCommentsPanel id={`review-comments-${review.id}`}>
            <div className="post-comments">
              <div className="post-comments-head">
                <span>{t(locale, "commentsHeading").replace("{count}", String(review.comments))}</span>
                {review.comments > review.preview.length && (
                  <Link href={`${page}#commentaires`} className="more-link">
                    {t(locale, "seeAllComments")} →
                  </Link>
                )}
              </div>
              {review.preview.map((c) => (
                <div className="mini-comment" key={c.id}>
                  <Avatar user={c.profile} />
                  <div>
                    <div className="comment-head">
                      <Link href={`/profil/${c.profile.username}`} className="link-under">
                        <b>{c.profile.display_name}</b>
                      </Link>
                      <DemoBadge show={c.profile.is_demo} />
                      <span>{timeAgo(c.created_at, locale)}</span>
                    </div>
                    <p className="comment-body">
                      <MentionText text={c.body} />
                    </p>
                    <Link href={`${page}#c-${c.id}`} className="text-btn">
                      {t(locale, "replyLabel")}
                    </Link>
                  </div>
                </div>
              ))}
              {me && <CommentForm reviewId={review.id} me={me} />}
            </div>
          </ReviewCommentsPanel>
        </ReviewCommentsDisclosure>
      ) : (
        <ReviewMeta review={review} canLike={canLike} canSave={Boolean(me)} locale={locale} />
      )}
    </article>
  );
}

// Barre d'actions d'un avis : j'aime, commentaires, partage (qui propose aussi WhatsApp).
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
