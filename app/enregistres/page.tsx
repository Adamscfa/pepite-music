import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ReviewCard from "@/components/ReviewCard";
import { getCurrentProfile, getSavedReviews } from "@/lib/data";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/server-locale";

export const metadata: Metadata = { title: "Avis enregistrés" };

export default async function SavedReviewsPage() {
  const [me, locale] = await Promise.all([getCurrentProfile(), getLocale()]);
  if (!me) redirect("/connexion");
  const { available, reviews } = await getSavedReviews(me.id);

  return (
    <>
      <div className="eyebrow">{t(locale, "savedReviews")}</div>
      <h1 style={{ fontSize: 30, marginBottom: 16 }}>{t(locale, "savedReviewsTitle")}</h1>
      {!available ? (
        <div className="empty">{t(locale, "savedReviewsUnavailable")}</div>
      ) : reviews.length ? (
        <div className="feed">
          {reviews.map((review) => (
            <ReviewCard key={review.id} review={review} canLike />
          ))}
        </div>
      ) : (
        <div className="empty">{t(locale, "savedReviewsEmpty")}</div>
      )}
    </>
  );
}
