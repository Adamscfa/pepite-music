# L'application Android Pépite Music

Une vraie application, indépendante de Chrome : elle affiche
`https://pepite-music.com` dans sa propre fenêtre. Quand le site change,
l'application change aussi, sans nouvelle version à publier. Une nouvelle version
ne sert que pour changer l'application elle-même (logo, notifications…) ou pour
suivre les règles de Google.

- Identifiant : `com.adamscfa.pepite` (définitif après la première publication)
- Version : `versionCode` et `versionName` dans `app/build.gradle`
- Fenêtre, liens et connexion Google : `MainActivity.java`
- Partager, enregistrer, copier : `pont.js` (côté site) et `Pont.java` (côté téléphone)
- Notifications : `Reveil.java` (réception) et `Notifications.java` (autorisation, son)
- Logo : `res/drawable/logo_lancement.xml` et `logo_icone.xml`, en vectoriel (toujours nets)

## À régler une fois : les notifications

L'application reçoit les notifications par Firebase (gratuit), projet
`pepite-music`. Le site lui envoie un simple « réveil », et l'application demande
elle-même au site ce qu'il y a de neuf : aucun message privé ne passe par Firebase.

Le site a besoin d'une clé **secrète** pour envoyer ces réveils :

1. Dans la console Firebase, **Paramètres du projet > Comptes de service >
   Générer une nouvelle clé privée**. Un fichier `.json` se télécharge.
2. Dans Cloudflare, Worker `pepite-music`, **Settings > Variables and Secrets**,
   ajouter `FIREBASE_SERVICE_ACCOUNT`, type **Secret**, avec tout le contenu du
   fichier.
3. Effacer ensuite le fichier de l'ordinateur. Ne jamais le mettre dans ce dépôt
   ni l'envoyer à quelqu'un : il permet d'envoyer des notifications à tous.

`app/google-services.json` n'est pas cette clé : il ne contient que des
identifiants publics, présents dans chaque APK. Il peut rester dans le dépôt.

Le son est `res/raw/nouveaute.mp3`. Android retient le son d'un canal pour
toujours : pour en changer, changer aussi le nom `CANAL` dans `Notifications.java`.

## À régler une fois : la connexion Google

Google refuse la connexion dans la fenêtre d'une application. Elle s'ouvre donc un
instant dans le navigateur, puis revient dans Pépite. Pour autoriser ce retour,
dans Supabase, **Authentication > URL Configuration > Redirect URLs**, ajouter :

`com.adamscfa.pepite://auth/callback`

Sans cela, le membre se retrouve sur le site dans son navigateur au lieu de
revenir dans l'application. La connexion par e-mail et mot de passe n'est pas
concernée.

## Construire l'application

Il faut Node, Java 17 ou plus récent (celui d'Eclipse est trouvé tout seul) et
les outils Android (Android Studio). Depuis le dossier du dépôt :

| Commande | Résultat |
| --- | --- |
| `node android/construire.mjs --essai` | `android/pepite-essai.apk`, pour essayer sur son téléphone. **À ne pas publier.** |
| `node android/construire.mjs --creer-cle` | `android/android.keystore`, la clé de signature. **Une seule fois.** |
| `node android/construire.mjs` | `android/pepite.aab` (Google Play) et `android/pepite.apk` (autres sites), signés |

**La clé est irremplaçable** : sans elle ou sans son mot de passe, plus aucune
mise à jour n'est possible sur les sites qui distribuent l'APK. La copier à deux
endroits sûrs. Ne jamais l'envoyer sur GitHub (elle est ignorée par Git).

L'APK d'essai et la version publiée n'ont pas la même clé : désinstaller l'un
avant d'installer l'autre.

## Ouvrir les liens Pépite dans l'application (facultatif)

Pour qu'un lien `pepite-music.com` reçu par message s'ouvre dans l'application :

1. La dernière commande affiche une ligne `SHA256: AA:BB:…`. La copier.
2. Dans Cloudflare, Worker `pepite-music`, **Settings > Variables and Secrets**,
   ajouter `ANDROID_APP_SHA256_CERT_FINGERPRINTS` (type **Secret**) avec cette
   valeur.
3. Vérifier que `https://pepite-music.com/.well-known/assetlinks.json` affiche
   l'empreinte, puis réinstaller l'application.
4. Google Play signe avec **sa propre clé** : copier aussi, dans la Play Console,
   l'empreinte SHA-256 du « certificat de clé de signature de l'application » et
   l'ajouter après la première, séparée par une virgule.

## Publier

Pour chaque nouvelle version, augmenter `versionCode` (5, 6, 7…) et `versionName`
dans `app/build.gradle`, puis reconstruire.

- **Google Play** : envoyer `pepite.aab`. Un compte personnel récent doit d'abord
  faire un test fermé avec 12 testeurs pendant 14 jours d'affilée.
- **Uptodown, APKPure, Aptoide…** : envoyer `pepite.apk`.
- **Le site** : la commande copie aussi l'APK dans `public/pepite-music.apk`, que le
  bouton « Télécharger l'appli » donne aux téléphones Android. Enregistrer ce
  fichier et mettre le site en ligne.

Adresses demandées par les formulaires :

- Confidentialité : `https://pepite-music.com/confidentialite`
- Conditions : `https://pepite-music.com/conditions`
- Contact : `https://pepite-music.com/contact`

Créer les comptes, accepter les contrats, payer et vérifier son identité : seul le
propriétaire peut le faire.
