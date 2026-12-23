import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import LanguageSelector from "@/components/LanguageSelector";
import PushSettings from "@/components/PushSettings";
import SoundToggle from "@/components/SoundToggle";
import ThemeToggle from "@/components/ThemeToggle";
import { getCurrentProfile } from "@/lib/data";
import { readTheme } from "@/lib/theme";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/server-locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { title: t(locale, "settings") };
}

export default async function SettingsPage() {
  const [locale, cookieStore, me] = await Promise.all([getLocale(), cookies(), getCurrentProfile()]);
  const theme = readTheme(cookieStore.get("theme")?.value);

  return (
    <div className="legal-narrow account-settings">
      <div className="eyebrow">{t(locale, "accountSettings")}</div>
      <h1>{t(locale, "settings")}</h1>
      <section className="box account-setting">
        <div>
          <h2>{t(locale, "language")}</h2>
          <p className="small">{t(locale, "languageDescription")}</p>
        </div>
        <LanguageSelector locale={locale} />
        <p className="small">{t(locale, "languageSaved")}</p>
      </section>
      <section className="box account-setting">
        <div>
          <h2>{t(locale, "theme")}</h2>
          <p className="small">{t(locale, "themeDescription")}</p>
        </div>
        <ThemeToggle initial={theme} withLabel locale={locale} />
      </section>
      {me && (
        <section className="box account-setting">
          <div>
            <h2>{t(locale, "notificationsSettings")}</h2>
            <p className="small">{t(locale, "notificationsSettingsDescription")}</p>
          </div>
          <PushSettings locale={locale} />
        </section>
      )}
      <section className="box account-setting">
        <div>
          <h2>{t(locale, "sounds")}</h2>
          <p className="small">{t(locale, "soundsDescription")}</p>
        </div>
        <SoundToggle locale={locale} />
      </section>
      <Link href="/reglages/bloques" className="link-under">
        {t(locale, "blockedMembers")}
      </Link>
    </div>
  );
}
