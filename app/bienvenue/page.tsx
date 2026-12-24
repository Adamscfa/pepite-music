import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import Avatar from "@/components/Avatar";
import DemoBadge from "@/components/DemoBadge";
import { toggleFollow } from "@/app/social-actions";
import { getCurrentProfile, getSuggestedMembers } from "@/lib/data";
import { parseArtists } from "./artists";
import ClaimInvite from "./ClaimInvite";
import { AlbumsStep, ArtistsStep } from "./steps";
import InstallStep from "./InstallStep";
import { getLocale } from "@/lib/server-locale";
import { t, type Locale } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: t(await getLocale(), "welcomeEyebrow") };
}

const STEP_KEYS = [
  "onboardingStepArtists",
  "onboardingStepRatings",
  "onboardingStepMembers",
  "onboardingStepPhone",
] as const;

// Premier pas après l'inscription : choisir ses artistes, noter un album, suivre des membres.
export default async function WelcomePage({ searchParams }: PageProps<"/bienvenue">) {
  const [me, locale] = await Promise.all([getCurrentProfile(), getLocale()]);
  if (!me) redirect("/connexion?mode=inscription");
  const { etape, artistes } = await searchParams;
  const step = Math.min(4, Math.max(1, Number(etape) || 1));

  return (
    <div className="onboard">
      <ClaimInvite locale={locale} />
      <div className="eyebrow">{t(locale, "welcomePersonalized").replace("{name}", me.display_name)}</div>
      <ol className="onboard-steps">
        {STEP_KEYS.map((key, i) => (
          <li key={key} aria-current={step === i + 1 ? "step" : undefined} className={step > i + 1 ? "done" : undefined}>
            <span>{i + 1}</span> {t(locale, key)}
          </li>
        ))}
      </ol>
      {step === 1 && <ArtistsStep locale={locale} />}
      {step === 2 && <AlbumsStep artists={parseArtists(artistes)} locale={locale} />}
      {step === 3 && <MembersStep locale={locale} />}
      {step === 4 && <InstallStep locale={locale} />}
    </div>
  );
}

async function MembersStep({ locale }: { locale: Locale }) {
  const me = await getCurrentProfile();
  const members = me ? await getSuggestedMembers(me) : [];
  const tx = (key: Parameters<typeof t>[1]) => t(locale, key);
  return (
    <>
      <h1>{tx("membersToFollowTitle")}</h1>
      <p className="small">{tx("membersToFollowInstruction")}</p>
      {members.length ? (
        <div className="suggest">
          {members.map((m) => (
            <div key={m.id} className="suggest-card">
              <Link href={`/profil/${m.username}`} className="post-author">
                <Avatar user={m} />
                <span>
                  <b>
                    {m.display_name} <DemoBadge show={m.is_demo} />
                  </b>
                  <small>
                    {m.count} {tx("reviews")}
                    {m.shared
                      ? tx(m.shared === 1 ? "sharedGenreLabel" : "sharedGenresLabel").replace("{count}", String(m.shared))
                      : ""}
                  </small>
                </span>
              </Link>
              {m.bio && <p className="small">{m.bio}</p>}
              <form action={toggleFollow}>
                <input type="hidden" name="user_id" value={m.id} />
                <input type="hidden" name="follow" value="1" />
                <button className="btn">{tx("followAction")}</button>
              </form>
            </div>
          ))}
        </div>
      ) : (
        <p className="empty">{tx("noSuggestedMembers")}</p>
      )}
      <div className="onboard-actions">
        <Link href="/bienvenue?etape=4" className="btn big-btn">
          {tx("continue")}
        </Link>
      </div>
    </>
  );
}
