import Link from "next/link";
import HeroSlider, { type Slide } from "@/components/HeroSlider";
import Icon from "@/components/Icon";
import LoadMore from "@/components/LoadMore";
import MobileHighlights from "@/components/MobileHighlights";
import ReviewCard from "@/components/ReviewCard";
import RightRail from "@/components/RightRail";
import { getCurrentProfile, getRecentReviews } from "@/lib/data";
import { getNewReleases } from "@/lib/deezer";
import { getHomeTrends } from "@/lib/home";
import { Suspense } from "react";
import { FeedSkeleton, HomeHeroSkeleton, MobileHighlightsSkeleton, RightRailSkeleton } from "@/components/HomeSkeletons";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/server-locale";

async function HomeFeatured({
  hasAccount,
  locale,
}: {
  hasAccount: boolean;
  locale: Awaited<ReturnType<typeof getLocale>>;
}) {
  const tx = (key: Parameters<typeof t>[1]) => t(locale, key);
  const [trends, newReleases] = await Promise.all([getHomeTrends(), getNewReleases(6)]);
  const topAlbums = trends.albums;
  const slides: Slide[] = [
    {
      title: tx("welcome"),
      text: tx("welcomeText"),
      cta: hasAccount
        ? { href: "/explorer", label: tx("exploreNow") }
        : { href: "/connexion?mode=inscription", label: tx("createAccount") },
      covers: topAlbums.slice(0, 5).map((a) => a.cover),
    },
    {
      title: tx("weeklyReleases"),
      text: tx("weeklyReleasesText"),
      cta: { href: "/explorer#nouveautes", label: tx("seeNewReleases") },
      covers: newReleases.slice(0, 5).map((a) => a.cover),
    },
    {
      title: tx("trendingNow"),
      text: tx("trendingText").replace("{place}", trends.label),
      cta: { href: "/classements", label: tx("seeCharts") },
      covers: topAlbums.slice(5, 10).map((a) => a.cover),
    },
    // Le premier bandeau reste toujours ; les autres seulement si Deezer a répondu.
  ].filter((s, i) => i === 0 || s.covers.length > 0);

  return slides.length > 0 ? <HeroSlider slides={slides} /> : null;
}

export default async function FeedPage({ searchParams }: PageProps<"/">) {
  const [me, locale, params] = await Promise.all([getCurrentProfile(), getLocale(), searchParams]);
  const tx = (key: Parameters<typeof t>[1]) => t(locale, key);
  const followingOnly = Boolean(me) && params.fil === "abonnements";
  // Le fil se charge par paquets de 15 avis (plus léger sur une connexion 4G).
  const PAGE = 15;
  const shown = Math.min(150, Math.max(PAGE, Number(params.n) || PAGE));

  return (
    <div className="with-rail">
      <div className="feed-col">
        {me?.onboarded === false && (
          <Link href="/bienvenue" className="onboard-banner">
            <Icon name="sparkle" size={24} />
            <span>
              <b>{tx("finishOnboarding")}</b>
              <small>{tx("finishOnboardingText")}</small>
            </span>
            <span className="more-link">{tx("start")}</span>
          </Link>
        )}
        <Suspense fallback={<HomeHeroSkeleton />}>
          <HomeFeatured hasAccount={Boolean(me)} locale={locale} />
        </Suspense>
        {/* Ces blocs arrivent juste après le reste de la page, sans la retarder. */}
        <Suspense fallback={<MobileHighlightsSkeleton />}>
          <MobileHighlights />
        </Suspense>

        <div className="feed-head">
          <h2 className="section-title" style={{ margin: 0 }}>
            {followingOnly ? tx("followingFeed") : tx("communityFeed")}
          </h2>
          {me && (
            <div className="tabs" style={{ margin: 0 }}>
              <Link href="/" aria-current={followingOnly ? undefined : "page"}>
                {tx("everyone")}
              </Link>
              <Link href="/?fil=abonnements" aria-current={followingOnly ? "page" : undefined}>
                {tx("myFollowing")}
              </Link>
            </div>
          )}
        </div>

        <Suspense fallback={<FeedSkeleton />}>
          <FeedContent
            followedBy={followingOnly ? me!.id : undefined}
            limit={shown}
            canLike={Boolean(me)}
            followingOnly={followingOnly}
            pageSize={PAGE}
            locale={locale}
          />
        </Suspense>
      </div>
      <Suspense fallback={<RightRailSkeleton />}>
        <RightRail />
      </Suspense>
    </div>
  );
}

async function FeedContent({
  followedBy,
  limit,
  canLike,
  followingOnly,
  pageSize,
  locale,
}: {
  followedBy?: string;
  limit: number;
  canLike: boolean;
  followingOnly: boolean;
  pageSize: number;
  locale: Awaited<ReturnType<typeof getLocale>>;
}) {
  const reviews = await getRecentReviews({ followedBy, limit });
  if (!reviews.length) {
    return <div className="empty">{t(locale, followingOnly ? "emptyFollowing" : "emptyFeed")}</div>;
  }
  return (
    <div className="feed">
      {reviews.map((review) => (
        <ReviewCard key={review.id} review={review} canLike={canLike} withComments />
      ))}
      {reviews.length >= limit - 5 && limit < 150 && (
        <LoadMore href={`/?${followingOnly ? "fil=abonnements&" : ""}n=${limit + pageSize}`} />
      )}
    </div>
  );
}
