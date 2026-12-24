// L'application Android, téléchargée directement depuis le site (public/pepite-music.apk).
// Le fichier est remplacé par « node android/construire.mjs » à chaque nouvelle version.
export const APK_URL = "/pepite-music.apk";

// Un téléphone Android qui n'est pas déjà dans l'application (elle ajoute « PepiteAndroid » à la page).
export function canDownloadApk() {
  return /android/i.test(navigator.userAgent) && !("PepiteAndroid" in window);
}
