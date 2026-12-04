"use client";

import { useActionState } from "react";
import { hideReview, reportReview, type FormState } from "@/app/social-actions";
import { t, type Locale } from "@/lib/i18n";

// Menu des actions de publication : masquage personnel ou signalement à la modération.
export default function ReportButton({ reviewId, locale }: { reviewId: number; locale: Locale }) {
  const [hideState, hideAction, hiding] = useActionState<FormState, FormData>(hideReview, {});
  const [reportState, reportAction, reporting] = useActionState<FormState, FormData>(reportReview, {});

  return (
    <details className="report publication-menu">
      <summary
        className="icon-round"
        aria-label={t(locale, "morePublicationActions")}
        title={t(locale, "morePublicationActions")}
      >
        ⋮
      </summary>
      <div className="report-box publication-menu-box">
        {hideState.done ? (
          <p className="small publication-menu-message">{t(locale, "publicationHidden")}</p>
        ) : (
          <form action={hideAction}>
            <input type="hidden" name="review_id" value={reviewId} />
            <button className="publication-menu-action" disabled={hiding}>
              {t(locale, "notInterestedPublication")}
            </button>
          </form>
        )}

        {reportState.done ? (
          <p className="small publication-menu-message">{t(locale, "publicationReported")}</p>
        ) : (
          <details className="publication-report">
            <summary className="publication-menu-action">
              {t(locale, "reportPublication")}
            </summary>
            <form action={reportAction} className="publication-report-form">
              <input type="hidden" name="review_id" value={reviewId} />
              <select name="reason" className="select" aria-label={t(locale, "reportReason")} defaultValue="mechant">
                <option value="mechant">{t(locale, "reportReasonMean")}</option>
                <option value="spam">{t(locale, "reportReasonSpam")}</option>
                <option value="hors-sujet">{t(locale, "reportReasonOffTopic")}</option>
                <option value="autre">{t(locale, "reportReasonOther")}</option>
              </select>
              <button className="btn ghost" disabled={reporting}>
                {t(locale, "sendReport")}
              </button>
            </form>
          </details>
        )}
        {hideState.error && <p className="error publication-menu-error">{hideState.error}</p>}
        {reportState.error && <p className="error publication-menu-error">{reportState.error}</p>}
      </div>
    </details>
  );
}
