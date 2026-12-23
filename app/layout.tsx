import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Noto_Color_Emoji, Sofia_Sans, Sofia_Sans_Condensed } from "next/font/google";
import { ServiceWorker } from "@/components/AppPanel";
import BrowserInstallPrompt from "@/components/BrowserInstallPrompt";
import CloseMenus from "@/components/CloseMenus";
import ErrorReporter from "@/components/ErrorReporter";
import Header from "@/components/Header";
import InAppBrowserNotice from "@/components/InAppBrowserNotice";
import LocaleProvider from "@/components/LocaleProvider";
import PlayerProvider from "@/components/Player";
import SetupNotice from "@/components/SetupNotice";
import "./globals.css";
import { getLocale } from "@/lib/server-locale";
import { t } from "@/lib/i18n";
import { readTheme } from "@/lib/theme";
import { siteUrl } from "@/lib/seo";

// Une même famille en deux largeurs : normale pour le texte, condensée pour les titres (comme sur une affiche).
const sans = Sofia_Sans({ variable: "--font-sans", subsets: ["latin", "latin-ext"] });
const display = Sofia_Sans_Condensed({ variable: "--font-display", subsets: ["latin", "latin-ext"], weight: "800" });
// Emojis en couleur, identiques sur tous les appareils (Windows les dessine autrement sinon).
const emoji = Noto_Color_Emoji({ variable: "--font-emoji", subsets: ["emoji"], weight: "400", preload: false });

// Les pages dépendent du membre connecté : on les génère à chaque visite.
export const dynamic = "force-dynamic";

// Adresse publique du site, pour les liens dans les aperçus de partage.

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    metadataBase: new URL(siteUrl),
    openGraph: { siteName: "Pépite Music", locale: { fr: "fr_FR", en: "en_US", es: "es_ES" }[locale], type: "website" },
    title: { default: t(locale, "siteTitle"), template: "%s · Pépite Music" },
    description:
      t(locale, "siteDescription"),
    appleWebApp: { capable: true, title: "Pépite Music", statusBarStyle: "default" },
    // Preuve pour Google Search Console que le site t'appartient (ne pas retirer).
    verification: { google: "AU7CAOumaYPBj34VBEA-VClCTZQU8SVilVN1_n1nVIY" },
  };
}

export const viewport: Viewport = {
  interactiveWidget: "resizes-content",
  themeColor: "#151515",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Noir par défaut, sauf si un autre thème a été choisi avec le bouton ☀/☾.
  const [cookieStore, locale] = await Promise.all([cookies(), getLocale()]);
  const theme = readTheme(cookieStore.get("theme")?.value);
  return (
    <html
      lang={locale}
      className={`${sans.variable} ${display.variable} ${emoji.variable}`}
      data-theme={theme === "auto" ? undefined : theme}
    >
      <body>
        <ServiceWorker />
        <ErrorReporter />
        <CloseMenus />
        <PlayerProvider>
          <LocaleProvider locale={locale}>
            <InAppBrowserNotice locale={locale} />
            <BrowserInstallPrompt locale={locale} />
            <div className="shell">
              <Header />
              <main>
                <SetupNotice />
                {children}
              </main>
            </div>
          </LocaleProvider>
        </PlayerProvider>
      </body>
    </html>
  );
}
