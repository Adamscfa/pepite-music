export type Theme = "auto" | "light" | "dark";

// Pépite est noir par défaut. Le mode clair et le mode automatique (réglage du
// téléphone) restent possibles avec le bouton du thème, retenus dans un cookie.
export function readTheme(cookie: string | undefined): Theme {
  return cookie === "light" || cookie === "auto" ? cookie : "dark";
}
