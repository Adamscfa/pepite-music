// Construit l'application Android de Pépite.
//
//   node android/construire.mjs --essai      APK d'essai, à installer sur son propre téléphone
//   node android/construire.mjs --creer-cle  crée la clé de signature (une seule fois)
//   node android/construire.mjs              APK et AAB signés, à publier
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ici = path.dirname(fileURLToPath(import.meta.url));
const cle = path.join(ici, "android.keystore");
const windows = process.platform === "win32";
const essai = process.argv.includes("--essai");

function arreter(message) {
  console.error(`\n${message}`);
  process.exit(1);
}

function lancer(commande, args, options = {}) {
  const resultat = spawnSync(commande, args, { stdio: "inherit", ...options });
  if (resultat.error || resultat.status !== 0) arreter(`Échec : ${path.basename(commande)} ${args[0]}`);
}

function trouverJdk() {
  const dossiers = [process.env.JAVA_HOME];
  const chercher = (parent, suite = "") => {
    if (existsSync(parent)) for (const nom of readdirSync(parent)) dossiers.push(path.join(parent, nom, suite));
  };
  chercher("C:/Program Files/Eclipse Adoptium");
  chercher("C:/Program Files/Java");
  chercher(path.join(homedir(), ".p2/pool/plugins"), "jre"); // JDK fourni avec Eclipse
  for (const dossier of dossiers.filter(Boolean)) {
    const javac = path.join(dossier, "bin", windows ? "javac.exe" : "javac");
    if (!existsSync(javac)) continue;
    const version = spawnSync(javac, ["-version"], { encoding: "utf8" });
    if (Number(/javac (\d+)/.exec(version.stdout + version.stderr)?.[1]) >= 17) return dossier;
  }
  arreter("Java 17 ou plus récent (JDK) est introuvable. Installe-le depuis https://adoptium.net puis recommence.");
}

function trouverSdk() {
  const sdk =
    process.env.ANDROID_HOME ??
    (windows ? path.join(process.env.LOCALAPPDATA, "Android/Sdk") : path.join(homedir(), "Android/Sdk"));
  if (!existsSync(sdk)) arreter("Les outils Android sont introuvables. Installe Android Studio puis recommence.");
  return sdk;
}

const jdk = trouverJdk();

if (process.argv.includes("--creer-cle")) {
  if (existsSync(cle)) arreter("La clé android/android.keystore existe déjà : elle n'a pas été touchée.");
  lancer(path.join(jdk, "bin", "keytool"), [
    "-genkeypair", "-keystore", cle, "-storetype", "PKCS12", "-alias", "android",
    "-keyalg", "RSA", "-keysize", "4096", "-validity", "10000", "-dname", "CN=Pepite Music",
  ]);
  console.log("\nClé créée : android/android.keystore. Copie ce fichier et son mot de passe en lieu sûr.");
  process.exit(0);
}

if (!essai && !existsSync(cle)) {
  arreter("Il manque la clé de signature. Lance d'abord : node android/construire.mjs --creer-cle");
}

// Le mot de passe est demandé ici et transmis à Gradle sans jamais être écrit sur le disque.
async function demanderMotDePasse() {
  if (process.env.PEPITE_CLE_MOT_DE_PASSE) return process.env.PEPITE_CLE_MOT_DE_PASSE;
  if (!process.stdin.isTTY) arreter("Lance cette commande dans un terminal pour taper le mot de passe de la clé.");
  process.stdout.write("Mot de passe de la clé (rien ne s'affiche) : ");
  process.stdin.setRawMode(true);
  process.stdin.setEncoding("utf8");
  let saisie = "";
  for await (const morceau of process.stdin) {
    for (const c of morceau) {
      if (c === "\r" || c === "\n") {
        process.stdin.setRawMode(false);
        console.log();
        return saisie;
      }
      if (c === "\u0003") process.exit(1);
      saisie = c === "\b" || c === "\u007f" ? saisie.slice(0, -1) : saisie + c;
    }
  }
}
const motDePasse = essai ? "" : await demanderMotDePasse();

lancer(windows ? ".\\gradlew.bat" : "./gradlew", ["--no-daemon", ...(essai ? ["assembleDebug"] : ["assembleRelease", "bundleRelease"])], {
  cwd: ici,
  shell: windows,
  env: {
    ...process.env,
    JAVA_HOME: jdk,
    ANDROID_HOME: trouverSdk(),
    // Java fait confiance aux mêmes certificats que Windows : sinon un antivirus qui
    // inspecte les connexions (Avast…) bloque les téléchargements.
    ...(windows && { JAVA_TOOL_OPTIONS: "-Djavax.net.ssl.trustStoreType=Windows-ROOT" }),
    PEPITE_CLE_FICHIER: cle,
    PEPITE_CLE_MOT_DE_PASSE: motDePasse,
  },
});

const sorties = path.join(ici, "app/build/outputs");
const fichiers = essai
  ? [["apk/debug/app-debug.apk", "pepite-essai.apk"]]
  : [["apk/release/app-release.apk", "pepite.apk"], ["bundle/release/app-release.aab", "pepite.aab"]];
for (const [source, nom] of fichiers) {
  copyFileSync(path.join(sorties, source), path.join(ici, nom));
  console.log(`Prêt : android/${nom}`);
}
if (!essai) {
  // Le site propose ce même fichier aux téléphones Android (bouton « Télécharger l'appli »).
  copyFileSync(path.join(ici, "pepite.apk"), path.join(ici, "../public/pepite-music.apk"));
  console.log("Prêt : public/pepite-music.apk (en ligne à la prochaine mise à jour du site)");
  // En anglais : keytool plante en français sur certaines versions de Java.
  console.log("\nEmpreinte SHA-256 de ta clé, à donner au site :");
  lancer(path.join(jdk, "bin", "keytool"), ["-J-Duser.language=en", "-list", "-v", "-keystore", cle, "-alias", "android", "-storepass:env", "PEPITE_CLE_MOT_DE_PASSE"], {
    env: { ...process.env, PEPITE_CLE_MOT_DE_PASSE: motDePasse },
  });
}
