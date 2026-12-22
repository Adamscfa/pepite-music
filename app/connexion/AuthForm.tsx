"use client";

import Link from "next/link";
import { useState, useActionState } from "react";
import { useFormStatus } from "react-dom";
import Icon from "@/components/Icon";
import { type Locale, t } from "@/lib/i18n";
import { signIn, signInWithGoogle, signUp, type AuthState } from "./actions";

function GoogleSubmitButton({ locale }: { locale: Locale }) {
  const { pending } = useFormStatus();
  const tx = (key: Parameters<typeof t>[1]) => t(locale, key);

  return (
    <button className="btn google auth-google" type="submit" disabled={pending}>
      {pending ? (
        <span className="auth-spinner" aria-hidden="true" />
      ) : (
        <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
          <path
            fill="#FFC107"
            d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
          />
          <path
            fill="#FF3D00"
            d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
          />
          <path
            fill="#4CAF50"
            d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
          />
          <path
            fill="#1976D2"
            d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
          />
        </svg>
      )}
      <span>{pending ? tx("signingIn") : tx("continueGoogle")}</span>
    </button>
  );
}

function PasswordVisibilityButton({
  visible,
  onToggle,
  locale,
}: {
  visible: boolean;
  onToggle: () => void;
  locale: Locale;
}) {
  const tx = (key: Parameters<typeof t>[1]) => t(locale, key);

  return (
    <button
      type="button"
      className="auth-reveal"
      aria-label={tx(visible ? "hidePassword" : "showPassword")}
      aria-pressed={visible}
      onClick={onToggle}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {visible ? (
          <>
            <path d="M3 3l18 18" />
            <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
            <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5.5 0 9 5.5 9 7a9.8 9.8 0 0 1-2.3 3.3M6.2 6.2C4.1 7.7 3 10.2 3 12c0 1.5 3.5 7 9 7 1.1 0 2.1-.2 3-.6" />
          </>
        ) : (
          <>
            <path d="M3 12s3.2-7 9-7 9 7 9 7-3.2 7-9 7-9-7-9-7z" />
            <circle cx="12" cy="12" r="2.5" />
          </>
        )}
      </svg>
    </button>
  );
}

export default function AuthForm({
  linkError,
  googleError,
  signUpFirst,
  locale,
}: {
  linkError: boolean;
  googleError: boolean;
  signUpFirst: boolean;
  locale: Locale;
}) {
  const [mode, setMode] = useState<"in" | "up">(signUpFirst ? "up" : "in");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [inState, inAction, inPending] = useActionState<AuthState, FormData>(signIn, {});
  const [upState, upAction, upPending] = useActionState<AuthState, FormData>(signUp, {});
  const tx = (key: Parameters<typeof t>[1]) => t(locale, key);

  return (
    <div className="auth auth-layout">
      <aside className="auth-showcase">
        <div className="auth-illustration-slot">
          <img src="/logo-mark.png" width="92" height="64" alt="" />
        </div>
        <p className="auth-kicker">{tx("welcomeEyebrow")}</p>
        <h2>{tx("authPromoTitle")}</h2>
        <p className="auth-showcase-copy">{tx("authPromoDescription")}</p>
        <div className="auth-discovery-note">
          <Icon name="music" size={18} />
          <span>{tx("findNextGem")}</span>
        </div>
      </aside>

      <section className="auth-panel" aria-labelledby="auth-title">
        <p className="auth-kicker auth-panel-kicker">{tx("welcomeEyebrow")}</p>
        <h1 id="auth-title">{mode === "in" ? tx("loginTitle") : tx("createAccountTitle")}</h1>
        <p className="auth-intro">{tx("authIntro")}</p>

        <div className="auth-tabs" role="tablist" aria-label={tx("login")}>
          <button
            type="button"
            role="tab"
            id="auth-tab-login"
            aria-selected={mode === "in"}
            aria-controls="auth-form-panel"
            onClick={() => setMode("in")}
          >
            {tx("haveAccount")}
          </button>
          <button
            type="button"
            role="tab"
            id="auth-tab-signup"
            aria-selected={mode === "up"}
            aria-controls="auth-form-panel"
            onClick={() => setMode("up")}
          >
            {tx("registerTab")}
          </button>
        </div>

        {linkError && <p className="error auth-alert" role="alert">{tx("confirmationError")}</p>}
        {googleError && <p className="error auth-alert" role="alert">{tx("googleError")}</p>}

        <form action={signInWithGoogle}>
          <GoogleSubmitButton locale={locale} />
        </form>

        <div className="or auth-or">{tx("orEmail")}</div>

        {mode === "in" ? (
          <form action={inAction} className="auth-form" id="auth-form-panel" role="tabpanel" aria-labelledby="auth-tab-login">
            <input type="hidden" name="locale" value={locale} />
            <label className="auth-field" htmlFor="login-email">
              <span>{tx("email")}</span>
              <span className="auth-input-wrap">
                <Icon name="mail" size={18} />
                <input
                  className="auth-input"
                  id="login-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                />
              </span>
            </label>
            <label className="auth-field" htmlFor="login-password">
              <span>{tx("password")}</span>
              <span className="auth-input-wrap">
                <Icon name="lock" size={18} />
                <input
                  className="auth-input"
                  id="login-password"
                  name="password"
                  type={showLoginPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                />
                <PasswordVisibilityButton
                  visible={showLoginPassword}
                  onToggle={() => setShowLoginPassword((visible) => !visible)}
                  locale={locale}
                />
              </span>
            </label>
            <div className="auth-forgot-row">
              <Link href="/connexion/oubli">{tx("forgotPassword")}</Link>
            </div>
            <button className="btn auth-submit" type="submit" disabled={inPending}>
              {inPending && <span className="auth-spinner" aria-hidden="true" />}
              {inPending ? tx("signingIn") : tx("signIn")}
            </button>
            {inState.error && <p className="error auth-alert" role="alert">{inState.error}</p>}
          </form>
        ) : (
          <form action={upAction} className="auth-form" id="auth-form-panel" role="tabpanel" aria-labelledby="auth-tab-signup">
            <input type="hidden" name="locale" value={locale} />
            <label className="auth-field" htmlFor="signup-username">
              <span>{tx("username")}</span>
              <span className="auth-input-wrap">
                <Icon name="user" size={18} />
                <input
                  className="auth-input"
                  id="signup-username"
                  name="username"
                  required
                  minLength={3}
                  maxLength={20}
                  pattern="[a-zA-Z0-9_.]+"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-describedby="signup-username-help"
                />
              </span>
              <small id="signup-username-help">{tx("usernameHelp")}</small>
            </label>
            <label className="auth-field" htmlFor="signup-display-name">
              <span>{tx("displayName")}</span>
              <span className="auth-input-wrap">
                <Icon name="user" size={18} />
                <input
                  className="auth-input"
                  id="signup-display-name"
                  name="display_name"
                  maxLength={40}
                  placeholder={tx("optional")}
                  autoComplete="name"
                />
              </span>
            </label>
            <label className="auth-field" htmlFor="signup-email">
              <span>{tx("email")}</span>
              <span className="auth-input-wrap">
                <Icon name="mail" size={18} />
                <input
                  className="auth-input"
                  id="signup-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                />
              </span>
            </label>
            <label className="auth-field" htmlFor="signup-password">
              <span>{tx("password")}</span>
              <span className="auth-input-wrap">
                <Icon name="lock" size={18} />
                <input
                  className="auth-input"
                  id="signup-password"
                  name="password"
                  type={showSignupPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="new-password"
                />
                <PasswordVisibilityButton
                  visible={showSignupPassword}
                  onToggle={() => setShowSignupPassword((visible) => !visible)}
                  locale={locale}
                />
              </span>
            </label>
            <p className="small legal-note auth-legal">
              {locale === "fr" ? (
                <>En créant ton compte, tu acceptes les <Link href="/conditions">conditions d&apos;utilisation</Link> et la <Link href="/confidentialite">politique de confidentialité</Link>.</>
              ) : locale === "en" ? (
                <>By creating an account, you agree to the <Link href="/conditions">Terms of Service</Link> and <Link href="/confidentialite">Privacy Policy</Link>.</>
              ) : (
                <>Al crear una cuenta, aceptas las <Link href="/conditions">condiciones de uso</Link> y la <Link href="/confidentialite">política de privacidad</Link>.</>
              )}
            </p>
            <button className="btn auth-submit" type="submit" disabled={upPending}>
              {upPending && <span className="auth-spinner" aria-hidden="true" />}
              {upPending ? tx("creatingAccount") : tx("createAccount")}
            </button>
            {upState.error && <p className="error auth-alert" role="alert">{upState.error}</p>}
            {upState.message && <p className="success auth-alert" role="status">{upState.message}</p>}
          </form>
        )}
      </section>
    </div>
  );
}
