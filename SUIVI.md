# Suivi du projet Pépite

Ce fichier sert de mémoire au projet. Il dit où on en est et quoi faire ensuite,
pour pouvoir reprendre le travail depuis n'importe quel compte ou n'importe quelle
conversation. **À mettre à jour à chaque nouvelle étape.**

Dernière mise à jour : 25 décembre 2026

## Le projet en bref

Pépite est un réseau social pour noter et critiquer des albums et des chansons
(un peu comme Letterboxd, mais pour la musique).

- **Code** : ce dépôt GitHub, `Adamscfa/pepite-music`
- **Site** : Next.js 16 (dossier `app/`)
- **Comptes et base de données** : Supabase
- **Albums, titres, pochettes, extraits** : API Deezer (sans clé)
- **Mise en ligne** : le propriétaire héberge maintenant le site sur Cloudflare
  Workers. Le déploiement utilise OpenNext (`wrangler.jsonc`). Vercel reste
  branché au dépôt, mais son compte est bloqué et ses déploiements échouent.

Le README explique comment lancer le site et brancher Supabase pas à pas.

## Ce qui est fait

Tout a été construit le 25 octobre 2026 (pull requests n°1 à n°8).

1. Création de l'app : fil d'avis, recherche Deezer, page album avec note de
   1 à 5 étoiles et avis, profil (n°1)
2. Albums du moment sur l'accueil (n°2)
3. Logo Pépite dans la barre du haut et l'onglet (n°3)
4. Réseau social : photos de profil, favoris, abonnements, « j'aime »,
   commentaires, listes (n°4)
5. Recherche et notes des chansons, page titre (n°5)
6. Notifications, réactions emoji, coup de cœur, signalements, messages privés
   entre amis, « Pépite de la semaine » et nouveau design (n°6)
7. Page Classements : tops Deezer France et Monde, par genre (n°7)
8. Classements : choisir le top d'un autre pays (n°8)

9. Nouvelle interface (1er novembre 2026) : barre latérale vert très sombre,
   couleurs vertes d'origine gardées (vert du logo, vert néon en mode sombre),
   grande barre de recherche, bandeau d'accueil qui défile, cartes
   d'avis avec les derniers commentaires, colonne de droite (albums tendance,
   top contributeurs). Nouvelle page **Explorer** (nouveaux artistes, albums
   tendance, genres, titres et albums les plus commentés). **Réponses aux
   commentaires** et « j'aime » sur les commentaires, avec tri Top / récents.
10. Membres de démonstration (1er novembre 2026) : 8 membres imaginaires,
    marqués « Démo » sur le site, avec avis, commentaires, réponses et
    « j'aime » sur de vrais albums. Fichier `06-comptes-demo.sql` ; on les
    efface tous avec `demo-supprimer.sql`.
11. Messages et notifications en direct (1er novembre 2026) : un nouveau
    message apparaît tout seul dans la conversation ouverte, et les pastilles
    du menu se mettent à jour sans rafraîchir. Fichier `07-temps-reel.sql`.
12. Messages façon WhatsApp (1er novembre 2026) : coches « envoyé » et
    « lu » (bleues), heure sur chaque message, emojis en grand et en couleur,
    barre d'écriture collée en bas (Entrée pour envoyer). Les messages ne sont
    plus répétés dans les notifications.
13. Grande mise à jour (1er novembre 2026) :
    - **Appli installable** (icône sur l'écran d'accueil) et **notifications
      sur le téléphone** (messages, j'aime, commentaires, réponses, mentions,
      abonnements). Clés VAPID à mettre dans Vercel.
    - **Premier pas** des nouveaux membres (`/bienvenue`) : genres préférés,
      3 albums à noter, membres à suivre.
    - **Partage sur WhatsApp** sur chaque avis.
    - **Musique d'ici** dans Explorer : Top Côte d'Ivoire, coupé-décalé,
      zouglou, rap ivoirien, afrobeats.
    - **Pour toi** : recommandations d'après tes notes.
    - **Ton année en musique** (`/profil/<pseudo>/annee`).
    - Messages : « en train d'écrire… », « Vu à », jours, recommander un
      album depuis la conversation.
    - **Mentions @pseudo** dans les commentaires (avec notification).
    - **Modération** (`/moderation`, pour les administrateurs) et **suivi des
      erreurs** du site.
14. Téléphone (1er novembre 2026) : menu du bas avec de vraies icônes et
    bouton « Publier » au centre, cartes d'avis compactes, bandeau plus
    court, pas de zoom automatique sur iPhone, thème dans le menu du compte.
    Nouvelle icône de lecture des extraits (cercle au trait + triangle).
15. Lancement (1er novembre 2026) : mot de passe oublié, e-mails en français
    (`supabase/emails/`), pages Confidentialité / Conditions / Contact,
    suppression de compte, bloquer un membre, limite anti-spam, fil chargé par
    15 avis avec « Voir plus », notifications automatiques le lundi (Pépite de
    la semaine) et le jeudi (rappel de vote).
16. Faire venir du monde (1er novembre 2026) : **lien d'invitation** personnel
    (`/invite/<pseudo>`, abonnement mutuel dès l'inscription, compteur et
    encart « Invite tes amis » sur son profil). Fichier `11-invitations.sql`.
    (Les images à poster `/partager` ont été retirées à la demande.)
17. Tendances de chez soi (1er novembre 2026) : la page Classements, les albums
    et titres tendance (accueil, colonne de droite, téléphone, Explorer)
    suivent le **pays du visiteur** (en-tête Vercel `x-vercel-ip-country`,
    relié au « Top <pays> » de Deezer, `lib/trends.ts`). Un pays, le Monde ou
    la France choisi sur Classements est retenu un an (cookie `top_pays`, posé
    dans `proxy.ts`). Sans pays trouvé : la France, comme avant. Ne marche que
    sur Vercel (en local, toujours la France). Aucun SQL.
18. Classement d'un pays ou du Monde affiché comme celui de la France
    (1er novembre 2026) : top albums, top artistes et top titres, tirés du
    « Top <pays> » de Deezer (`getPlaylistChart` dans `lib/deezer.ts`).
    Un artiste sans photo chez Deezer (image grise) prend la pochette de son
    titre classé. Le « Top UK » de Deezer est vide pour l'instant.
    Par genre (Rap, Jazz…), Deezer renvoie toujours les mêmes « top artistes » :
    on les tire désormais des titres du genre.
19. Noms des pays en français (1er novembre 2026) : « Top Côte d'Ivoire »,
    « Top Sénégal », « en Côte d'Ivoire », « au Sénégal »… (`lib/country-names.ts`).
20. Studio TikTok (1er novembre 2026), page `/studio`, réservée aux admins (lien
    dans le menu) : choisir un thème (top d'un pays, Top Monde, mieux notés sur
    Pépite, sorties, au hasard), albums ou titres, 5 ou 10. Pépite prépare un
    carrousel d'images verticales 1080 × 1920 (couverture, une image par album
    avec son rang, image de fin « Lien en bio ») et le texte avec hashtags.
    Bouton pour tout enregistrer (menu de partage sur téléphone). La
    publication sur TikTok se fait à la main (carrousel photo, programmation
    dans TikTok Studio) : TikTok limite et contrôle la publication automatique.
    Accéléré : plus de recherche des photos d'artistes, images gardées une
    journée par le navigateur (l'enregistrement ne les refabrique plus).
    Images recadrées pour la zone sûre de TikTok (rien sous la barre du haut,
    le texte du bas ni les boutons de droite), police Inter en gras ;
    enregistrement en JPEG par paquets de 4 (12 d'un coup échouait sur Android).
21. Tableau de bord (2 novembre 2026), page `/tableau-de-bord`, réservée aux
    admins : membres inscrits (démo exclus), nouveaux du jour / 7 / 30 jours,
    actifs de la semaine, premier pas terminé, avis et commentaires,
    inscriptions par jour sur 30 jours, les plus suivis, les plus actifs et les
    50 derniers inscrits. Aucun e-mail ni message privé affiché. Aucun SQL.
22. Accueil plus rapide (2 novembre 2026) : tendances, top contributeurs,
    Pépite de la semaine et compteurs préparés une seule fois par visite
    (`lib/home.ts`, partagés entre la colonne de droite et les bandeaux du
    téléphone), gardés 5 minutes pour tout le monde (donc jusqu'à 5 minutes de
    retard sur ces chiffres), et affichés juste après le reste de la page avec
    des emplacements gris en attendant (`components/HomeSkeletons.tsx`).
23. Profil modifiable (4 novembre 2026) : sur son profil, chaque membre peut
    changer son nom, son pseudo `@`, sa bio et sa photo. L'édition suit le
    nouveau modèle : photo centrée, bouton « Modifier », puis sections « About »,
    « Nom » et « Identifiant » avec édition au crayon. Les relations restent
    attachées à l'ID du compte ; les anciennes adresses de profil, d'invitation
    et mentions continuent de pointer vers le membre après un changement de
    pseudo. Fichier `12-pseudos-modifiables.sql` (après le 11) pour les alias.
24. Langues (4 novembre 2026) : français, anglais et espagnol. À la première
    visite, Pépite suit la langue préférée du navigateur (`es-ES` compris) ;
    si le navigateur n'indique aucune langue prise en charge, les visiteurs
    situés en Espagne (en-tête Vercel `x-vercel-ip-country`) voient l'espagnol.
    Le choix peut être modifié et retenu dans **Paramètres > Langue** (cookie
    local, aucun SQL). Navigation, accueil, recherche, connexion, Explorer,
    classements et réglages principaux sont traduits. Les textes des autres
    pages restent à traduire.
25. Contraste du menu de langue (4 novembre 2026) : texte des choix et options
    rendu lisible dans les réglages, avec les thèmes clair et sombre.
26. Studio TikTok (4 novembre 2026) : cliquer une image ou un paquet sur ordinateur
    télécharge les fichiers au lieu d’ouvrir le menu de partage. Sur téléphone,
    le partage natif reste disponible pour enregistrer dans la galerie.
27. Confidentialité (4 novembre 2026) : la page présente désormais des
    informations générales sur la protection des données, sans mentionner de
    loi, d'autorité ni de pays en particulier.
28. Ancienne version du Studio conservée (5 novembre 2026) : carrousel de
    couvertures et tops Deezer d'albums, titres ou artistes, avec téléchargement.
    La nouvelle option « affiche Top 10 » a été retirée après des erreurs
    persistantes sur le site.
29. Profil et icônes (5 novembre 2026) : l'éditeur de profil garde toute sa
    largeur sur téléphone au lieu d'être tassé dans une colonne. La recommandation
    d'album utilise une enveloppe avec @ et le lien « Mon année en musique »
    affiche une icône de profil avec graphique.
30. Supprimer messages et notifications (5 novembre 2026) : sur chaque message
    qu'on a envoyé, un menu « ⋮ » apparaît au survol de la bulle, avec « Supprimer
    le message » (deux clics pour confirmer : il disparaît chez les deux, comme
    sur WhatsApp). Dans la liste des conversations, un bouton corbeille vide toute
    la conversation avec un ami (🗑 puis clic de confirmation). Sur chaque
    notification, une croix « ✕ » pour l'effacer. Fichier `13-suppressions.sql`
    à exécuter après le 12 : il autorise la suppression dans la base et ajoute la
    fonction `delete_thread`.
31. Boutons album (5 novembre 2026) : l'enveloppe de recommandation est alignée
    à gauche et prend la couleur Pépite quand le formulaire s'ouvre. Le cœur des
    favoris devient rose après l'ajout et reste coloré si l'album est déjà favori.
32. Chargement plus fluide (5 novembre 2026) : la page d'un album récupère en
    même temps les données Deezer, les avis et la session, au lieu d'attendre
    chaque étape l'une après l'autre. Aucun changement visuel ou SQL.
33. Messages sur téléphone (5 novembre 2026) : comme WhatsApp, le nom de l'ami
    reste en haut, les messages défilent dans leur propre zone et la barre
    d'écriture reste juste au-dessus du clavier. La fenêtre suit le clavier sur
    les navigateurs Android compatibles. Aucun changement SQL.
34. Défilement de la conversation (5 novembre 2026) : sur téléphone, l'en-tête,
    les messages et la saisie occupent trois rangées distinctes. Le fil a sa
    propre zone défilante et le clavier redimensionne toujours la conversation.
    La page elle-même reste verrouillée pendant la conversation : seul le fil
    défile, sans déplacer le cadre.
35. Requêtes des contributeurs (5 novembre 2026) : l'accueil et Explorer ne
    récupèrent plus toutes les colonnes de 3 000 avis pour compter les membres ;
    seules les données de comptage et les champs de profil affichés sont lus.
    Aucun changement visuel ou SQL.
36. Préparation Play Store (5 novembre 2026) : configuration Android en Trusted
    Web Activity (`android/twa-manifest.json`) et route d'association au domaine
    (`/.well-known/assetlinks.json`) prêtes. La publication attend le compte Play
    Console du propriétaire, la clé de signature et son empreinte SHA-256 dans
    Vercel. Voir `android/LISEZ-MOI.md`.
37. Menu du compte (5 novembre 2026) : retrait du raccourci « Messages » (déjà
    disponible dans la barre du bas) et du choix de langue (déjà dans Paramètres).
    Les liens Messages et Langue dans leurs emplacements habituels restent actifs.
38. Barre du haut sur téléphone (5 novembre 2026) : pour les visiteurs non
    connectés, le logo et la recherche restent sur la première ligne ; paramètres,
    langue et thème sont alignés sur une deuxième ligne. Le bouton d'inscription
    du haut est masqué car l'inscription est déjà dans la barre du bas.
39. Barre mobile des visiteurs (5 novembre 2026) : masquage de toute la rangée
    Paramètres / Langue / Thème sur téléphone pour garder un en-tête compact.
    Les réglages restent disponibles sur ordinateur et dans Paramètres.
40. Thème sur téléphone (5 novembre 2026) : l'icône de changement de thème est
    placée à côté de la recherche pour tous les visiteurs, connectés ou non.
41. Prototype vidéo hebdomadaire (10 novembre 2026) : un premier squelette SQL,
    Remotion et une page admin ont été ajoutés, puis retirés à la demande.
42. Retrait de la file vidéo (10 novembre 2026) : suppression de la page d'envoi
    et de validation, des liens admin et des sources Remotion. Si les SQL 14 ou
    15 ont été exécutés, supprimer d'abord les MP4 dans **Supabase > Storage >
    weekly-videos**, puis exécuter `supabase/16-retirer-videos.sql`. Cela ne
    touche pas aux colonnes `is_admin` et `is_demo`, utilisées ailleurs.
43. Affiche Top 10 dans le Studio (12 novembre 2026) : nouveau choix **Format >
    Affiche Top 10** sur `/studio`. Une seule image 1080 × 1350 (format 4:5 des
    publications photo TikTok et Instagram) : grand titre (« TOP 10 TITRES »),
    pays et « cette semaine », deux colonnes de 5 avec rang, pochette, titre et
    artiste, fond de couleur pointillé, logo Pépite et adresse du site en bas.
    Marche avec tous les thèmes (top d'un pays, Monde, mieux notés, sorties, au
    hasard) et les albums, titres ou artistes. La couleur suit le drapeau du pays
    (orange pour la Côte d'Ivoire, vert pour le Sénégal ou le Nigeria, rouge pour
    le Kenya, bleu pour la France ou l'Afrique du Sud…) et peut être changée dans
    **Couleur**. Code : `lib/studio-poster.tsx`. Pour éviter les pannes de la
    première version (n°28) : textes toujours d'un seul bloc, pochettes
    téléchargées à l'avance avec 4 secondes maximum, case vide si Deezer ne répond
    pas. Aucun SQL.
44. Vidéos dans le Studio (12 novembre 2026) : deux nouveaux formats dans
    **Format** sur `/studio`. **Vidéo « Ta note ? »** (environ 18 s) : accroche
    modifiable (« Quel album mérite… 5 ÉTOILES ? »), puis 4 albums, un par un,
    avec « Ta note ? » et les étoiles qui se remplissent. **Vidéo duel**
    (environ 14 s) : « DUEL D'ALBUMS », puis 2 manches « 1 VS 2 » avec « Qui
    gagne ? Commente 1 ou 2 ». Les deux finissent par « Crée ton compte » et
    l'adresse du site. Vidéos 1080 × 1920, **muettes** (la musique s'ajoute dans
    TikTok). Elles sont fabriquées dans le navigateur pendant la lecture (canvas
    et MediaRecorder) : aucun serveur vidéo ni outil à installer ; garder la page
    ouverte pendant l'enregistrement. MP4 sur Chrome (ordinateur et Android
    récents), sinon WebM. Les pochettes passent par `/studio/cover` (admins,
    images Deezer seulement). Code : `app/studio/StudioVideo.tsx`. Aucun SQL.
45. Flèche « descendre » dans les conversations (12 novembre 2026) : comme sur
    WhatsApp, une flèche ronde apparaît en bas à droite dès qu'on remonte dans les
    messages, et ramène au dernier message d'un toucher. Sur téléphone, l'arrivée
    dans une conversation, l'envoi et la réception d'un message descendent aussi
    jusqu'en bas de la zone des messages (avant, seule la page descendait).
    Code : `app/messages/[username]/ScrollDown.tsx` et `scroll.ts`. Aucun SQL.
46. Google, chargement et Deezer (12 novembre 2026) :
    - **Google** : `robots.txt` et plan du site `sitemap.xml` (pages principales,
      chaque album et titre noté, profils des vrais membres). Les pages album,
      titre et artiste ont une description (« noté 4,3/5 (12 notes) sur Pépite »)
      et des données structurées pour que Google puisse afficher les étoiles.
      Code : `app/robots.ts`, `app/sitemap.ts`, `lib/seo.tsx`.
    - **Écrans de chargement** sur les pages album, titre, artiste, profil,
      Classements et Explorer : des emplacements gris s'affichent tout de suite
      (`components/PageSkeleton.tsx`).
    - **Deezer** : chaque appel est coupé au bout de 5 secondes ; une réponse
      d'erreur de Deezer n'est plus gardée des heures (nouvel essai, gardé
      10 minutes). Code : `get` dans `lib/deezer.ts`. Aucun SQL.
47. Plus de pays (12 novembre 2026) : la liste des tops pays (Studio, Classements,
    tendances) n'avait plus qu'une dizaine de pays, mélangés avec des playlists
    « Top Hits 1985 », car la liste du compte Deezer Charts ne répondait plus.
    Elle est maintenant lue page par page, et chaque pays manquant (environ 80
    pays connus, dont la Côte d'Ivoire, le Sénégal, le Cameroun, le Nigeria, le
    Kenya…) est cherché un par un, seulement chez Deezer Charts. Gardé une
    journée. Code : `getCountryCharts` dans `lib/deezer.ts`. Aucun SQL.
    Correctif le même jour : la recherche pays par pays pouvait prendre plus de
    10 secondes et faire planter Classements et le Studio. Elle s'arrête
    maintenant au bout de 3 secondes (pays d'Afrique et France cherchés en
    premier), la liste est gardée en mémoire 6 heures et se complète d'une
    visite à l'autre.
48. Connexion Google (14 novembre 2026) : le code note désormais le code et le
    motif d'un échec OAuth dans les journaux Vercel et indique les réglages
    Google/Supabase à vérifier. Le README distingue l'adresse de rappel Google
    (`...supabase.co/auth/v1/callback`) de l'adresse autorisée par Supabase
    (`.../auth/callback`). Le propriétaire doit vérifier les réglages du
    fournisseur et autoriser l'adresse exacte du site.
49. Messages entre abonnés mutuels (14 novembre 2026) : le site ne propose plus
    que les membres qui se suivent réciproquement, refuse l'ouverture d'une
    conversation si l'un des deux ne suit pas l'autre, et vérifie la règle avant
    l'envoi. La migration `supabase/17-messages-abonnement-mutuel.sql` protège
    aussi la lecture et l'envoi côté base de données, tout en conservant le
    contrôle des blocages. Le propriétaire doit exécuter ce fichier dans
    **Supabase > SQL Editor > Run** après `10-lancement.sql` et
    `13-suppressions.sql`.
50. Listes d'abonnés et d'abonnements (14 novembre 2026) : les compteurs du
    profil sont cliquables et ouvrent les listes correspondantes ; chaque
    personne affichée mène à son profil. Les listes sont triées des plus
    récents aux plus anciens. Aucun SQL à exécuter.
51. Proposition d'installation mobile après inscription (14 novembre 2026) :
    une quatrième étape facultative du parcours de bienvenue invite à ajouter
    Pépite à l'écran d'accueil, avec le bouton d'installation PWA sur les
    navigateurs compatibles et des indications Android/iPhone si le bouton
    automatique n'est pas disponible. Aucun SQL à exécuter ; ce n'est pas un
    lien vers une application Play Store publiée.
52. Icône de suppression des conversations (14 novembre 2026) : la corbeille
    est remplacée par une croix, sans retirer la confirmation de suppression.
    L'étape mobile de bienvenue rappelle aussi d'activer les notifications
    quand ce n'est pas déjà fait. Aucun SQL à exécuter.
53. Textes de publication du Studio (14 novembre 2026) : le texte à copier
    pour les carrousels, affiches et vidéos s'adapte à la langue principale
    du pays sélectionné (français, anglais ou espagnol). Les autres thèmes
    gardent le français. Aucun SQL à exécuter.
54. Navigateurs intégrés Instagram/TikTok (15 novembre 2026) : Android tente
    d'ouvrir l'adresse dans Chrome avec un lien `intent://` et garde un bouton
    de secours ; iPhone affiche une consigne pour le menu `•••` et « Ouvrir dans
    le navigateur ». Le retour OAuth reste dans le navigateur courant afin de
    ne pas perdre le code de session. Aucun SQL à exécuter.
55. Finitions visuelles inspirées des réseaux sociaux sobres (17 novembre
    2026) : les ombres, lueurs, flous et animations décoratives sont réduits.
    Les couleurs, la mise en page et les interactions restent les mêmes.
    Aucun SQL à exécuter.
56. État actif des liens « Mes albums » et « Mes favoris » (18 novembre
    2026) : le menu suit maintenant le fragment de profil sélectionné et
    colore le lien actif, y compris lors du retour arrière. Aucun SQL à exécuter.
57. Menu latéral (18 novembre 2026) : retrait du raccourci « Mes albums » ;
    « Mes favoris » reste disponible. Aucun SQL à exécuter.
58. Sécurité Next.js (25 novembre 2026) : mise à niveau de Next.js et de sa
    configuration ESLint de 16.4.3 à 16.4.6, version corrigée. Le rappel des
    mises à niveau de sécurité est activé dans `next.config.ts`. La compilation
    et le lint passent ; un avertissement subsiste dans le lecteur vidéo.
    Aucun SQL à exécuter.
59. Langue et duels dans le Studio (25 novembre 2026) : choix français, anglais
    ou espagnol pour les affiches et vidéos, avec détection automatique selon
    le pays si souhaité. Les vidéos duel permettent de modifier la question et
    la consigne de vote (titres ou albums). Aucun SQL à exécuter.
60. Choix des contenus vidéo (25 novembre 2026) : dans une vidéo du Studio,
    rechercher des albums ou des titres, retirer les propositions automatiques
    et composer sa liste personnelle (jusqu'à 4 éléments). L'ordre d'ajout
    devient l'ordre de la vidéo ; un duel demande 2 ou 4 choix. Aucun SQL.
61. Traduction du profil (25 novembre 2026) : les liens d'information, la
    suppression de compte et la page des membres bloqués suivent maintenant la
    langue choisie (français, anglais ou espagnol). Les autres pages qui ne
    sont pas encore traduites restent à traiter. Aucun SQL.
62. Inscription et premier accueil (25 novembre 2026) : les messages d'erreur
    du formulaire d'inscription et les quatre étapes de bienvenue suivent
    maintenant le français, l'anglais ou l'espagnol. Les consignes d'installation
    et de notifications s'adaptent aussi à la langue. Aucun SQL.
63. Fil d'avis et commentaires (25 novembre 2026) : traduction française,
    anglaise et espagnole de l'activité, du type d'avis, du partage, des
    commentaires, du tri, des réponses, des libellés accessibles et des erreurs
    d'envoi. Les dates relatives suivent aussi la langue choisie. Aucun SQL.
64. Tendances de l'accueil (25 novembre 2026) : les rubriques d'albums et de
    titres tendance, le pays affiché, les liens et les autres libellés des
    bandeaux sur téléphone et de la colonne latérale suivent la langue choisie.
    Aucun SQL.
65. Suppression d'une publication depuis sa carte (29 novembre 2026) : son auteur
    voit une icône de suppression, confirme l'action, puis la publication
    disparaît du fil. Le serveur vérifie la connexion et la propriété de l'avis.
    Aucun SQL.
66. Extraits Deezer (29 novembre 2026) : les liens MP3 de pré-écoute sont
    signés et expirent ; les détails des albums et titres ne gardent donc plus
    ces URL en cache pendant 24 heures. Leur cache est renouvelé toutes les
    30 minutes. Aucun SQL.
67. Barre de recherche modernisée (29 novembre 2026) : champ gris arrondi,
    grande loupe et bouton pour effacer la saisie, avec des libellés accessibles
    en français, anglais et espagnol. Les suggestions Deezer existantes restent
    inchangées. Aucun SQL.
68. Filtres de recherche (29 novembre 2026) : boutons Titres, Albums, Playlists
    et Artistes pour limiter les résultats à une catégorie. Les playlists sont
    cherchées dans Deezer et s’ouvrent sur Deezer. Aucun SQL.
69. Affichage des résultats de recherche (29 novembre 2026) : espacement corrigé
    entre les filtres et la liste pour que les deux panneaux ne se chevauchent
    plus, sur ordinateur comme sur téléphone. Aucun SQL.
70. Visibilité des filtres de recherche (29 novembre 2026) : boutons avec un
    fond distinct, texte contrasté et sélection vert vif pour mieux les repérer.
    Aucun SQL.
71. Nouveau domaine (1 décembre 2026) : les affiches et images de partage,
    les adresses canoniques/SEO, les notifications et la configuration Android
    utilisent maintenant `https://pepite-music.com`. Pour l'application Android,
    le propriétaire doit encore configurer l'empreinte SHA-256 Play dans Vercel
    puis reconstruire l'application. Aucun SQL.
72. Partage sur téléphone (1 décembre 2026) : le bouton ouvre un panneau fixe
    adapté à l'écran avec des choix WhatsApp, copie du lien et partage système.
    Le panneau ne se décale plus sur le bord de l'écran. Aucun SQL.
73. Partage d'avis en image (1 décembre 2026) : l'affiche verticale est intégrée
    au panneau « Partager » et se partage comme une vraie image en la touchant.
    Le bouton séparé « Image pour ta story » a été retiré. Le lien n'est pas
    ajouté à l'image ; il reste partageable séparément. Certains téléphones
    téléchargeront l'image si le partage de fichiers n'est pas pris en charge.
    Aucun SQL.
74. Barre d'actions des avis (2 décembre 2026) : présentation façon Facebook,
    avec les boutons « J’aime », « Commenter » et « Partager », leurs icônes et
    compteurs alignés et répartis sur la largeur. Le pouce « J’aime » est gardé.
    Aucun SQL.
75. Icône de partage (2 décembre 2026) : l'avion en papier remplace la flèche
    qui pouvait être comprise comme un bouton de repartage. La fonction
    « Partager » reste disponible ; Pépite ne propose pas de repartage. Aucun SQL.
76. Avis enregistrés (2 décembre 2026) : les libellés des actions sont masqués
    pour ne garder que les icônes et les compteurs. Un signet permet d'enregistrer
    un avis ou de le retirer ; la page « Enregistrés » est accessible depuis le
    menu. Le propriétaire doit exécuter `18-enregistrer-avis.sql` dans Supabase.
77. Commentaires inspirés des captures (2 décembre 2026) : les commentaires
    identifient l'auteur de l'avis, affichent les « J'aime » à droite, conservent
    les réponses en retrait et proposent une rangée d'émojis rapides dans le
    formulaire. Aucun SQL à exécuter.
78. Commentaires repliés sur l'accueil (2 décembre 2026) : les aperçus et le
    champ d'écriture restent cachés jusqu'à l'appui sur l'icône commentaire.
    Aucun SQL à exécuter.
79. Horodatages compacts (2 décembre 2026) : les heures de publication,
    commentaires, notifications et activités s'affichent en format court comme
    « 11h » ou « 3j », selon la langue. Aucun SQL à exécuter.
80. Commentaires en panneau mobile (2 décembre 2026) : l'icône ouvre une feuille
    sombre qui glisse du bas, avec arrière-plan assombri, commentaires défilants
    et saisie fixe. Tous les commentaires sont chargés à l'ouverture. Aucun SQL.
81. Défilement des commentaires mobiles (2 décembre 2026) : le panneau utilise
    maintenant une hauteur flex explicite pour réserver l'espace entre l'en-tête
    et la saisie; le geste vertical fonctionne dans la liste. Aucun SQL.
82. Cœurs de commentaires synchronisés (2 décembre 2026) : le cœur et son
    compteur changent ensemble; les clics répétés attendent la confirmation
    serveur, le compteur est confirmé depuis Supabase et les erreurs annulent le
    changement visuel. Aucun SQL.
83. Défilement imbriqué des réponses (2 décembre 2026) : seule la liste principale
    défile dans le panneau; les réponses imbriquées restent dans le même flux
    pour éviter les accrocs tactiles. Aucun SQL.
84. Distinguer les singles des albums (3 décembre 2026) : détection du type de
    sortie Deezer, retrait des singles des sélections d'albums, et redirection
    d'un single à un seul titre vers sa page de titre pour le noter. Le top
    albums de certains pays gardait toutefois les singles parmi les albums ;
    correction effectuée le 4 décembre. Aucun SQL.
85. Déploiement Cloudflare (3 décembre 2026) : ajout de l'adaptateur OpenNext,
    des commandes de build/aperçu/déploiement et de la configuration Wrangler
    pour le Worker `pepite-music`. Le build OpenNext et l'aperçu local répondent;
    pour activer le contrôle GitHub et déployer, le propriétaire doit mettre
    `npm run cf:build` comme commande de build dans **Workers Builds > Settings
    > Build**; garder `npx wrangler deploy` pour le déploiement et
    `npx wrangler preview` pour les aperçus. Les variables `NEXT_PUBLIC_…`
    doivent être présentes aussi à la compilation. Vercel signale « Account is
    blocked » : seul le propriétaire peut résoudre cela avec Vercel. Aucun SQL.
86. Diagnostic Cloudflare (3 décembre 2026) : le propriétaire signale une erreur
    1102 sur `pepite-music.com`, alors que l'adresse `workers.dev` fonctionne.
    Le code de cette branche ne conditionne pas les redirections à l'hôte; le
    proxy actualise toutefois la session Supabase sur les pages concernées.
    Correction ajoutée : les visiteurs sans cookie de session ne déclenchent
    plus aucun appel Supabase dans le proxy, et les routes d'images, de sitemap
    et les ressources statiques passent hors du proxy. Les images du Studio sont
    maintenant gardées un jour par le cache CDN. À vérifier après redéploiement.
    L'aperçu Top 10 est servi par `/studio/image`; le journal Cloudflare confirme
    que `logoDataUri()` échouait en lisant `public/logo-mark.png`, absent du
    bundle à `/bundle/public/logo-mark.png`. Corrigé dans le code en intégrant
    les données du logo dans le bundle, sans accès au système de fichiers. Le
    code Cloudflare est configuré dans `wrangler.jsonc` et ces corrections sont
    fusionnées dans `main` (PR #121 et #122). Aucun SQL.
87. Limite CPU Cloudflare (3 décembre 2026) : après la fusion de la PR #122,
    **Workers > Observability > Events** affiche `Worker exceeded CPU time limit`
    pour l'accueil et plusieurs pages Next.js, soit l'erreur 1102. Le compte est
    sur le plan Workers Free, limité à 10 ms CPU par requête; le rendu SSR peut
    dépasser cette limite. Les requêtes récentes testées sur `workers.dev`
    répondent, mais le journal indique des échecs intermittents. Le propriétaire
    doit passer au plan Workers Paid (à partir de 5 USD/mois) pour avoir 30 s
    CPU par défaut, puis vérifier **Workers > pepite-music > Settings > CPU
    Limits** et recharger le site. Aucun changement de code ni SQL ne peut
    augmenter la limite du plan Free.
88. Conversation sur mobile (3 décembre 2026) : ajout d'une marge de défilement
    sous le fil pour que le dernier message et la date restent visibles au-dessus
    de la barre de saisie collante et de la barre de navigation. Cette marge était
    ensuite écrasée par une règle mobile plus récente. Aucun SQL.
89. Mise en page bureau (3 décembre 2026) : empêcher la barre latérale et le
    contenu principal de créer un défilement horizontal de toute la page; les
    carrousels gardent leur propre défilement. Aucun SQL.
90. Supabase local (3 décembre 2026) : les variables de connexion étaient déjà
    renseignées dans le `.env.local` local et ignoré par Git. Redémarrage de
    `npm run dev` effectué; le bandeau de configuration a disparu et l'accueil
    répond en HTTP 200. Aucune valeur secrète copiée dans le dépôt. Aucun SQL.
91. Vérification du site public (3 décembre 2026) : depuis l'environnement de
    travail, `pepite-music.com` et `pepite-music.koneadams133.workers.dev`
    répondent en HTTP 200 et le bandeau Supabase est absent. `www.pepite-music.com`
    ne résout pas. Le propriétaire a ensuite confirmé que l'accès est revenu;
    une nouvelle vérification de `pepite-music.com` répond également HTTP 200.
    Le contrôle GitHub Workers Builds était en échec, mais la panne du site est
    maintenant résolue côté utilisateur.
92. Rendu du fil (3 décembre 2026) : regrouper les likes, commentaires et
    réactions de chaque avis en une seule passe au lieu de reparcourir toutes
    les données pour chaque carte. Les compteurs, commentaires visibles et
    ordre d'affichage restent identiques. Aucun SQL.
93. Conversation sur mobile (3 décembre 2026) : ne décaler le fil pour le clavier
    que lorsqu'un champ de saisie est actif et que le clavier réduit réellement
    l'écran. Le décalage inutile en bas est supprimé quand le clavier est fermé.
    Aucun SQL.
94. Conversation sur mobile (3 décembre 2026) : retirer le décalage vertical de
    66 px qui remontait encore la barre de saisie dans sa grille et la faisait
    chevaucher les derniers messages. Aucun SQL.
95. Dernier message sur téléphone (3 décembre 2026) : réserver une marge finale
    dans le conteneur défilant des messages et pour le défilement automatique,
    afin que le dernier message reste au-dessus de la barre de saisie, même avec
    la zone sûre du téléphone. Aucun SQL.
96. Singles dans les classements (4 décembre 2026) : retirer les singles du
    carrousel des albums des tendances internationales, tout en les gardant au
    classement des titres. Les extraits sont accessibles par un bouton sur les
    publications; l'album fait écouter son premier titre disponible. Aucun SQL.
97. Accueil plus rapide (4 décembre 2026) : charger le bandeau Deezer en
    parallèle après le fil, avec un emplacement réservé pendant le chargement,
    au lieu de retarder l'affichage du fil. Aucun SQL.
98. Aperçus Cloudflare (4 décembre 2026) : ajouter `"previews": {}` à
    `wrangler.jsonc`. Le build de la PR #129 échouait parce que la commande
    **Previews Base** était `npm run build`, qui ne génère pas
    `.open-next/worker.js`. Le réglage **Previews Base** a été modifié vers
    `npm run cf:build`, mais les builds #24456 et #efbcc ont encore enregistré
    l'ancienne commande. Après les mises à jour successives, lancer un build
    neuf et vérifier les commandes réellement affichées avant d'évaluer son
    résultat. Aucun SQL.
99. Menu des publications (4 décembre 2026) : remplacer l'action isolée «
    Signaler » du menu ⋮ par un menu avec « Ça ne m'intéresse pas » et
    « Signaler la publication ». Le masquage est enregistré individuellement
    dans la table `hidden_reviews` et retire la publication des fils de ce
    membre. Ajouter les traductions française, anglaise et espagnole.
    Aucun fonctionnement du masquage tant que le fichier `19-masquer-publications.sql`
    n'a pas été exécuté dans Supabase.
100. Résolution des conflits de la PR du menu (4 décembre 2026) : mettre la
    branche à jour depuis `main`, résoudre les différences uniquement dans
    `README.md` et `SUIVI.md`, puis pousser le résultat. GitHub confirme
    maintenant que la PR peut être fusionnée sans conflit. Aucun SQL.
101. Singles dans les classements Deezer (5 décembre 2026) : les pistes des
     playlists de classement ne contiennent pas toujours le type ni le nombre
     de titres de leur album. Pour les albums candidats, relire la fiche Deezer
     avant de remplir le classement d'albums; reconnaître aussi comme single
     toute sortie d'un seul titre. Appliqué à l'accueil, la page Classements,
     les Tops par pays/monde et les affiches du Studio. Aucun SQL.
102. Anciens avis sur des singles (5 décembre 2026) : les avis antérieurs à la
     détection des singles ont `track_id` vide, et apparaissaient donc comme avis
     d'album. À l'affichage, vérifier les fiches Deezer des avis sans titre puis
     les présenter sous leur unique morceau; faire aussi remonter ces avis sur
     la page du morceau et dans son résumé de notes. Aucun changement de base.
103. Invitation à installer Pépite (6 décembre 2026) : afficher après quelques
     secondes une invitation discrète aux visiteurs qui consultent le site dans
     un navigateur. Proposer l'installation native quand elle est prise en charge,
     sinon afficher les instructions adaptées à iPhone, Android ou ordinateur.
     L'invitation ne s'affiche pas si l'application est déjà installée et la
     présentation comme sa fermeture sont mémorisées pendant la session de
     navigation : un seul rappel par visite, puis il revient à la visite suivante,
     y compris pour les membres déjà inscrits. Aucun SQL.
104. Partage d'affiche sur mobile (7 décembre 2026) : préparer le fichier image
     à l'ouverture du panneau de partage pour préserver le geste de l'utilisateur
     nécessaire au partage natif Android; ajouter aussi un téléchargement direct
     de l'image pour les téléphones dont le navigateur ne partage pas les fichiers.
     Aucun SQL.
105. Top 10 du Studio pour la Côte d'Ivoire (10 décembre 2026) : si la liste des
     playlists pays est incomplète dans une requête isolée, relire la playlist
     Deezer par son ID au lieu de retomber sur le classement français. Versionner
     l'URL de l'affiche pour écarter les anciennes images en cache. Aucun SQL.
106. Question de note dans le Studio (12 décembre 2026) : rechercher librement
     un album, un titre ou un artiste dans Deezer, sélectionner sa pochette et
     générer une affiche verticale avec cinq étoiles vides et une question de
     notation. Ajouter l'enregistrement et le partage mobile de l'image ainsi
     que le texte de publication. Aucun SQL.
107. Fils d'avis plus rapides (14 décembre 2026) : charger en parallèle la
     normalisation Deezer des anciens avis sur singles et les données sociales,
     en évitant les recherches d'albums bloqués ou masqués. Aucun SQL.
108. Question du titre préféré (14 décembre 2026) : choisir un artiste dans le
     Studio et créer une affiche 4:5 avec quatre à six de ses titres populaires,
     leurs pochettes numérotées et une invitation à répondre en commentaire.
     Reprendre le fond orange, les titres blancs et la grille à deux colonnes
     des affiches Top 10. Aucun SQL.
109. Style Spotify pour la question du titre préféré (22 décembre 2026) :
     fond sombre, cartes arrondies, pochettes carrées, textes secondaires gris
     et repères verts, sans modifier les autres affiches du Studio. Aucun SQL.
110. Défilement horizontal sans barre (22 décembre 2026) : masquer les barres
     visibles des carrousels et filtres, garder le geste horizontal et afficher
     une flèche de progression sur les rangées de classements. Aucun SQL.
111. Classements plus fiables : ne pas précharger automatiquement les six
     autres classements de genre depuis chaque page. Les requêtes `_rsc` observées
     en production déclenchaient des chargements non demandés; un clic ouvre
     toujours le classement choisi. Aucun SQL.
112. Refonte des pages d'authentification : en-tête compact avec le logo
     officiel et le thème, formulaire connexion/inscription modernisé,
     affichage du mot de passe, états de chargement et erreurs accessibles.
     Les actions Supabase, Google OAuth, la récupération du mot de passe et les
     champs attendus sont conservés. Aucun SQL.
113. Commentaires compacts (22 décembre 2026) : fenêtre en thème Pépite,
     en-tête avec compteur, avatar et actions sous le texte, réponses reliées
     discrètement, rédaction fixe et sélecteur d'émojis repliable. Les actions
     Supabase existantes et les règles RLS ne changent pas. Aucun SQL.
114. Espacement des commentaires resserré (22 décembre 2026) : aligner les fils
     en haut de la liste, avec 12 px réguliers entre commentaires principaux;
     conserver les réponses et leur commande près du parent. Aucun SQL.
115. Barre de commentaire épinglée sur téléphone (22 décembre 2026) : réserver
     une hauteur minimale et fixer la zone de rédaction au bas de la feuille,
     indépendamment du défilement des commentaires. Aucun SQL.
116. Ouverture rapide des commentaires (22 décembre 2026) : afficher la zone de
     rédaction pendant le chargement de la liste et charger en parallèle les
     identifiants bloqués. Aucun SQL.
117. Pochettes sans bandes vertes (22 décembre 2026) : remplacer le dégradé vert
     visible en fond des pochettes non chargées ou sans image par un fond neutre.
     Les images d'album elles-mêmes ne changent pas. Aucun SQL.
118. Fond des pochettes du fil neutralisé (22 décembre 2026) : remplacer le
     dégradé derrière les pochettes ajustées au cadre vertical par le fond de
     carte, afin d'éviter les bandes vertes visibles autour des images. Aucun SQL.
119. Photos du fil bord à bord sur téléphone (22 décembre 2026) : afficher les
     pochettes sur toute la largeur de l'écran, sans marges latérales, tout en
     gardant les textes et commandes dans une zone de lecture confortable. Aucun SQL.
120. Cadre des photos du fil resserré (22 décembre 2026) : supprimer le cadre
     vertical autour des pochettes carrées sur téléphone et réduire l'espace avant
     l'image; l'affiche remplit désormais sa largeur sans vide intérieur. Aucun SQL.
121. Barre de commentaire remontée sur téléphone (22 décembre 2026) : réserver
     une zone inférieure suffisante sous le champ et le bouton d'envoi pour qu'ils
     restent visibles au-dessus de la barre système. Aucun SQL.
122. Diagnostic de la barre de commentaires mobile (22 décembre 2026) : le CSS
     livré contient bien la marge basse de 56 px, mais une règle mobile héritée
     la remplace ensuite par 12 px. Le build du commit fusionné dans `main`
     réussit; aucune action Supabase. Correctif ajouté pour empêcher ce conflit.
123. Barre de commentaire mobile corrigée (22 décembre 2026) : un sélecteur plus
     précis conserve les 56 px de marge même si l'ancienne règle mobile est
     présente. Vérifié dans le navigateur à 656 px de large, y compris avec
     l'ancienne règle injectée après le style. Aucun SQL.
124. Nouvelle identité visuelle (22 décembre 2026, branche
     `design/identite-pepite`) : vert du logo en aplats et jaune « pépite » pour
     les étoiles (mode sombre), le bandeau et le bouton Publier ; titres condensés
     (Sofia Sans Condensed) ; pochettes carrées ; avis séparés par des filets au
     lieu de cartes. Suppression des dégradés, halos, flammes, couronnes et
     hashtags, et textes d'accueil réécrits. Les couleurs et l'arrondi se règlent
     dans `:root`, en haut de `app/globals.css`. Le Studio et l'appli Android
     gardent l'ancien style. En ligne depuis la PR #164. Aucun SQL.
125. Images de partage au nouveau style (22 décembre 2026, branche
     `design/images-partage`) : aperçus de liens (accueil, album, titre, avis) et
     « story » d'un avis, avec pochette bord à bord, vert bouteille, étoiles
     jaunes et polices du site. La page d'un titre utilise enfin son image Pépite
     au lieu de la pochette seule. Les aperçus avec pochette font 800 × 420 pour
     rester légers (WhatsApp ignore les images trop lourdes). Tout se règle dans
     `lib/og.tsx`. En ligne depuis la PR #165. Aucun SQL.
126. Couleurs noir et vert du logo (22 décembre 2026, branche
     `design/noir-et-vert`) : remplacent le vert bouteille et le jaune, sur le site
     et les images de partage. Le site est noir par défaut (`lib/theme.ts`) ; le
     mode clair et le mode automatique restent disponibles avec le bouton du
     thème. Couleurs dans `:root` (`app/globals.css`) et dans `OG` (`lib/og.tsx`).
     En ligne depuis la PR #166. Aucun SQL.
127. Studio au noir et vert (22 décembre 2026, branche
     `design/studio-noir-et-vert`) : carrousels, affiches, questions et vidéos avec
     les couleurs et les polices du site, pochettes carrées, sans dégradé ni halo.
     L'affiche Top 10 est noire par défaut ; « Selon le pays » et les autres
     couleurs restent au choix. Après un changement de style, augmenter
     `STUDIO_IMAGE_VERSION` (`lib/studio.ts`) pour écarter les images en cache.
     En ligne depuis la PR #167. Aucun SQL.
128. Nouvelle messagerie (22 décembre 2026, branche `design/messagerie`) : sur
     ordinateur, la liste reste à gauche et la conversation s'ouvre à droite ;
     sur téléphone, la liste puis la conversation en plein écran. La liste est
     dans `app/messages/layout.tsx` et `InboxList.tsx`. Une longue conversation
     s'ouvre maintenant tout en bas. En ligne depuis la PR #168. Aucun SQL.
129. Menu « ⋯ » des publications (22 décembre 2026, branche
     `feat/menu-publication`, `components/PostMenu.tsx`). Lecteur : signaler, ne
     plus suivre (si on suit l'auteur), à propos de ce compte, copier le lien,
     masquer, accéder à la publication. Propriétaire : modifier (note, coup de
     cœur, texte et hashtags), désactiver ou activer les commentaires, supprimer
     avec une fenêtre de confirmation. Modifier ne remonte pas la publication dans
     le fil. Commentaires désactivés : les anciens restent visibles et seul le
     propriétaire peut encore écrire. SQL : `20-fermer-commentaires.sql`.
     En ligne depuis la PR #169.
130. Moins de requêtes vers Supabase (22 décembre 2026, branche
     `fix/moins-de-requetes-supabase`) : le quota de trafic gratuit était dépassé
     (fin du délai de grâce : 13 janvier 2027). `lib/shared-cache.ts` garde les
     données publiques dans le cache de Cloudflare, sans réglage à ajouter. Pour
     les visiteurs sans compte et les robots : avis, commentaires et classements
     gardés 2 minutes, liste des musiques notées 5 minutes, plan du site 1 heure.
     Une page d'album ou de titre sans avis ne demande plus rien à la base. Les
     membres connectés lisent toujours leurs avis en direct. Ne jamais mettre de
     donnée privée dans `shared()`. `unstable_cache` ne garde rien sur Cloudflare
     sans stockage configuré : ne pas s'en servir. Aucun SQL.

Aussi en place : connexion par e-mail et avec Google, thème clair/sombre,
images de partage (aperçus de liens et « story » d'un avis), page artiste.

131. Accueil léger et finitions (22 décembre 2026, branche
    `fix/accueil-leger-et-finitions`, aucun SQL) :
    - l'affiche de partage n'est chargée qu'à l'ouverture de « Partager »
      (avant : 15 affiches, environ 24 Mo, à chaque visite de l'accueil) ;
    - bandeau d'accueil : le titre ne passe plus sur les pochettes, et nouvelle
      promesse « La musique ivoirienne, notée par ceux qui l'écoutent » ;
    - le site s'appelle « Pépite Music » partout (sauf « Pépite de la semaine »,
      l'appli Android et les modèles d'e-mails, pas encore changés) ;
    - Google : titre et description de l'accueil, titres des scènes d'Explorer,
      albums et artistes des classements dans le plan du site ; une panne de
      Deezer n'affiche plus une fausse page « introuvable » (`findOrFail`) ;
    - téléphone : la recherche est une icône qui s'ouvre en plein écran ;
    - « Voir plus » seulement sur les avis longs, cases de favoris vides masquées
      sur le profil des autres, photo d'artiste même quand Deezer est saturé.

132. Commentaires façon TikTok / Instagram (23 décembre 2026, branche
    `design/commentaires-style-tiktok`, aucun SQL) : le propriétaire a préféré ce
    style connu à des idées plus originales (camps d'accord / pas d'accord, titre
    par titre, scène, tables). Liste sans traits, nom discret, heure et
    « Répondre » sous le texte, cœur à droite avec son nombre dessous (rien à 0).
    Réponses sur un seul retrait, affichées par 5, avec « Nom > Nom » quand on
    répond à une réponse. Dans le panneau : une seule barre en bas, qui sert aussi
    à répondre (« Réponse à … »), émojis toujours visibles, bouton d'envoi
    seulement s'il y a du texte. Après un envoi ou une suppression, la liste se
    met à jour sans disparaître, et le nouveau commentaire reste en tête. Les
    anciennes règles CSS du panneau, en plusieurs couches, sont remplacées par un
    seul bloc dans `globals.css`. La marge de 56 px sous le champ sur téléphone
    est gardée.

133. Dernier message toujours visible (23 décembre 2026, branche
    `fix/dernier-message-visible`, aucun SQL) : le message envoyé restait caché
    derrière la barre d'écriture quand le clavier s'ouvrait ou bougeait. La
    conversation reste maintenant collée en bas quand sa taille ou son contenu
    change (`ThreadView.tsx`, `scroll.ts`), sauf si on est remonté lire d'anciens
    messages. La descente se fait sans animation, car le clavier l'interrompait.
    Au-delà de 300 messages, une conversation montre désormais les 300 plus
    récents (avant : les 300 premiers, donc les nouveaux n'apparaissaient plus).

134. Clavier ouvert après l'envoi d'un message (23 décembre 2026, branche
    `fix/clavier-reste-ouvert`, aucun SQL) : toucher le bouton d'envoi retirait
    le curseur du champ, donc le téléphone fermait le clavier. Le bouton ne prend
    plus le curseur (`MessageForm.tsx`), et un double appui n'envoie plus deux
    fois. La correction n°133 (dernier message visible) est en ligne et confirmée
    par le propriétaire.

135. Menu « ••• » des conversations (23 décembre 2026, branche
    `feat/menu-conversation`, SQL : `21-options-conversation.sql`) : il remplace
    la croix rouge, qui cachait l'heure. Choix : voir le profil, couper ou
    réactiver les notifications de cette personne, bloquer (avec confirmation),
    supprimer « seulement pour moi » ou « pour nous deux ». Une cloche barrée
    signale une conversation coupée ; les messages y arrivent toujours, sans
    faire sonner le téléphone. Sans le fichier 21, couper les notifications et
    supprimer « seulement pour moi » affichent « Pas encore disponible » ; le
    reste marche. La fenêtre de `PostMenu.tsx` est devenue `PostDialog.tsx`,
    partagée. Le SQL n'a pas pu être essayé avant (pas de base d'essai).
    En ligne depuis la PR #175.

136. Sons des messages et notifications (23 décembre 2026, branche
    `feat/sons-notifications`, aucun SQL) : un petit son, choisi par le
    propriétaire, quand Pépite est ouvert (`lib/sounds.ts`, fichier
    `public/sons/nouveaute.mp3`, le même pour les deux). Réglage « Sons » dans Paramètres, gardé sur l'appareil,
    activé par défaut. Pas de son pour une conversation coupée ou un membre
    bloqué, et un seul son si plusieurs nouveautés arrivent ensemble. Le
    navigateur exige un premier toucher sur la page avant tout son. Appli
    fermée, c'est le son du téléphone qui sert : un site ne peut pas le choisir.
    En ligne depuis la PR #176.

137. Notifications du téléphone (23 décembre 2026, branche
    `fix/notifications-telephone`, aucun SQL) : elles ne s'affichaient jamais,
    pour deux raisons. Le site en ligne n'a pas de clé publique VAPID, donc le
    bouton « Activer les notifications » est caché. Et l'envoi aurait échoué
    même avec les clés : Cloudflare refusait la façon de signer (`lib/push.ts`,
    corrigé et essayé dans le moteur Cloudflare avec des clés jetables).
    La clé publique est dans `.env.local` ; la clé secrète, ajoutée par le
    propriétaire, est seulement dans Cloudflare. En ligne (PR #177 et #178).

138. Bandeau des nouveautés (23 décembre 2026, branche
    `feat/bandeau-notifications`, aucun SQL) : quand Pépite est ouvert, un
    message ou une notification s'affiche en haut de l'écran avec la photo, le
    nom et le début du texte (`NewsBanner.tsx`, `LiveUpdates.tsx`). On le touche
    pour ouvrir ; il part seul après 6 secondes. Rien pour une conversation
    coupée, un membre bloqué ou la conversation déjà ouverte. Pépite fermé,
    c'est le téléphone qui décide d'afficher ou non un bandeau.

139. Bandeau intérieur retiré (23 décembre 2026, branche
    `fix/retirer-bandeau`, aucun SQL) : le propriétaire ne veut **pas** de
    bandeau dans le site, seulement les notifications du téléphone quand on est
    sorti, comme WhatsApp. Le n°138 est annulé ; les sons restent. Sur Android,
    le bandeau en haut de l'écran dépend de l'importance donnée au site dans les
    réglages du téléphone (« Afficher à l'écran ») : le site ne peut pas la
    changer. L'application Play Store (`android/`) pourrait mieux la régler, à étudier.
    En ligne (PR #180).

140. Activation des notifications plus sûre (23 décembre 2026, branche
    `fix/activation-notifications`, aucun SQL) : le téléphone du propriétaire
    est bien réglé (Android, bannières permises) mais rien ne s'affiche.
    Défaut trouvé : le bouton disait « Notifications activées » même si le
    téléphone était enregistré pour un autre compte, ou pas enregistré du tout.
    Il est maintenant rattaché au compte connecté à chaque visite, et un
    abonnement fait avec une ancienne clé est refait. Nouveau bouton « Essayer
    une notification » (profil), qui donne la cause en cas d'échec :
    `cle-secrete-absente` ou `cles-differentes` (à corriger dans Cloudflare),
    `appareil-inconnu`, `appareil-desabonne`, `aucun-abonnement` (désactiver puis
    réactiver), `refus-…` (réponse de Google ou Apple), `compte`, `connexion`.
    En ligne (PR #181) : les notifications s'affichent sur le téléphone du propriétaire.

141. Notifications dans Paramètres et invitation (23 décembre 2026, branche
    `feat/inviter-notifications`, aucun SQL) : section « Notifications » dans
    Paramètres (activer, couper, essayer ; l'essai quitte le profil). Les
    membres qui ne les ont pas activées voient un encadré, comme celui de
    l'installation : une fois par visite, jamais les deux à la fois, jamais
    dans une conversation, et plus du tout si le membre les a coupées lui-même.
    Son : un site ne peut pas choisir celui d'une notification. Sur ordinateur,
    un onglet Pépite ouvert, même caché, joue donc le son de Pépite et la
    notification reste muette (`public/sw.js`). Sur téléphone, ou si Pépite est
    fermé sur l'ordinateur, c'est le son de l'appareil ; seule une vraie
    application Android pourrait changer cela.

142. Application Android sans Chrome (23 décembre 2026, branche
    `feat/appli-android`, aucun SQL) : le projet lié à Chrome (n°36) est remplacé
    par une vraie application (`android/app`) qui affiche le site dans sa propre
    fenêtre. Partage, enregistrement d'images, copie, choix de photo, liens
    externes, bouton retour et écran « Pas de connexion ». Logo de lancement et
    icône redessinés en vectoriel (l'image du site, 437 pixels, était floue en
    grand). `node android/construire.mjs` fabrique l'APK d'essai, la clé, puis
    l'APK et l'AAB à publier (voir `android/LISEZ-MOI.md`). Testée sur un
    téléphone virtuel, sans compte connecté.

143. Notifications de l'application Android (23 décembre 2026, même branche, aucun
    SQL) : par Firebase, avec le son de Pépite même quand l'application est fermée.
    Les réglages du site (Paramètres, encadré, bouton d'essai) servent aussi dans
    l'application. Côté site : `lib/push-app.ts`, avec la clé secrète
    `FIREBASE_SERVICE_ACCOUNT` à mettre dans Cloudflare. Les appareils de
    l'application sont dans la même table `push_subscriptions`, avec une adresse
    qui commence par `https://fcm.googleapis.com/pepite-app/`. Testé sur un
    téléphone virtuel avec de faux réveils ; l'envoi réel reste à essayer.

144. Notifications de l'application : tous les messages non lus (23 décembre 2026,
    branche `fix/messages-non-lus`, aucun SQL). Une notification par personne, avec
    ses 7 derniers messages non lus, au lieu du dernier seulement.
    `/api/push/latest` renvoie en plus `conversations` ; les navigateurs l'ignorent.
    Une notification balayée ne revient pas. Demande l'application 1.3.0.

145. Page album et page titre plus claires (24 décembre 2026, branche
    `fix/page-album-plus-claire`, aucun SQL) : « Ta note » est en haut, à droite
    du titre (juste sous le titre sur téléphone). Le coup de cœur, le texte et
    « Publier » n'apparaissent qu'après le choix d'une étoile, et les étoiles
    sont plus grandes et plus claires. Sans avis : « Pas encore de note » au
    lieu des barres à zéro. Favoris, Recommander et Pépite de la semaine sont
    réunis sur une seule rangée.

146. Avis après les titres sur téléphone (24 décembre 2026, branche
    `fix/avis-apres-titres`, aucun SQL) : pages album et titre, la liste montre
    5 titres (plus celui de la page), puis « Voir les N titres », et les avis
    viennent juste après. Sur ordinateur, rien ne change : avis à gauche, liste
    complète à droite.

147. Icônes unifiées (24 décembre 2026, branche `design/icones`, aucun SQL) :
    une seule famille au trait (tracés Lucide, licence ISC) dans
    `components/Icon.tsx`. Les caractères utilisés comme boutons (✕, ‹, ›, ⋯,
    ♫, 🎤, ▶) sont remplacés par de vraies icônes. Tableau de bord, Studio,
    Bloquer et les sons ont leur propre icône. Le logo WhatsApp est le vrai.
    Les étoiles des notes ne changent pas.

148. Inscription refaite autour des artistes (24 décembre 2026, branche
    `feat/inscription-artistes`, aucun SQL) : les nouveaux membres devaient
    noter des albums inconnus. L'étape 1 de `/bienvenue` demande maintenant les
    artistes écoutés (les plus suivis du pays et de la musique d'ici, avec une
    recherche) au lieu des genres. L'étape 2 propose les albums les plus connus
    de ces artistes, avec une recherche et un bouton « Je ne connais pas » qui
    remplace l'album. Une seule note suffit et l'étape peut être passée.
    `favorite_genres` est déduit des artistes, pour suggérer des membres.

149. Portée mondiale (24 décembre 2026, branche `feat/publication-android`, aucun
    SQL) : choix du propriétaire, Pépite Music ne se présente plus comme un site
    de musique ivoirienne. Nouvelle accroche « La musique, notée par ceux qui
    l'écoutent » sur l'accueil, dans Google et dans l'aperçu des liens, en trois
    langues. Les rubriques ivoiriennes d'Explorer restent. Fiche de l'application
    (textes et images) dans `android/fiche/`. Classements : les titres trop longs
    ne passent plus sous le bouton de lecture.

150. Télécharger l'application depuis le site (24 décembre 2026, branche
    `feat/telecharger-apk`, aucun SQL) : sur Android, la bannière et le bloc
    « Installer l'appli » téléchargent l'APK signé (`public/pepite-music.apk`),
    avec une aide en 3 étapes. iPhone et ordinateur gardent la version du
    navigateur ; rien ne s'affiche dans l'application. Code : `lib/android-app.ts`.

151. Pays en double dans le Studio (25 décembre 2026, branche
    `fix/studio-pays-en-double`, aucun SQL) : Deezer publie aussi des tops
    annuels (« Top France 2023 »), que le menu affichait sous le seul nom du
    pays. Le menu garde le top habituel de chaque pays et celui de l'année en
    cours, avec l'année (« Belgique 2026 ») ; l'affiche et le texte disent alors
    « en 2026 » et non « cette semaine ». « France » utilise le vrai « Top
    France » de Deezer : le classement général (`getChart(0)`) change selon le
    pays du serveur.

152. Vrai top France partout (25 décembre 2026, branche `fix/vrai-top-france`,
    aucun SQL) : Classements, l'accueil, Explorer, l'inscription et le plan du
    site utilisent la playlist « Top France » de Deezer (`getFranceChart` et
    `getFranceTracks` dans `lib/deezer.ts`). Avant, le résultat dépendait du
    pays du serveur. Si la playlist ne répond pas, l'ancien classement
    (`getChart(0)`) prend le relais. Les 12 albums affichés sont gardés 6 heures
    pour limiter les appels à Deezer. Les tops par genre
    dépendent encore du pays du serveur (voir le point 153).

153. Classements et nouveautés fiabilisés (25 décembre 2026, branche
    `fix/classements-et-nouveautes`, aucun SQL) :
    - genres : « Top Rap » au lieu de « Top Rap France », car Deezer classe
      selon le pays du serveur ;
    - menu de Classements : seulement le top habituel de chaque pays et celui de
      l'année en cours (`lib/country-charts.ts`, partagé avec le Studio). Un
      ancien lien ou choix « Top France 2023 » mène au top habituel du pays ;
    - nouveautés (Explorer, accueil, Studio) : la liste officielle de Deezer
      revient vide ; elles viennent de la playlist « Les nouveautés du
      vendredi » de l'équipe Deezer. Les albums sont vérifiés par paquets de 10,
      donc la rangée se complète au fil des premières visites ;
    - Studio « Au hasard » : le vrai « Top France » quand le classement est la France ;
    - si Deezer ne répond pas, un classement montre sa dernière bonne version,
      gardée 3 jours (`keepInReserve` dans `lib/shared-cache.ts`). Sans réserve, la
      page patiente et redemande deux fois avant de se dire indisponible.

## Base de données Supabase

Les fichiers du dossier `supabase/` se collent un par un dans
**SQL Editor > Run**, une seule fois chacun, dans cet ordre :

| Fichier | Pour quoi | Exécuté ? |
| --- | --- | --- |
| `schema.sql` | Comptes, albums, avis | oui |
| `02-reseau-social.sql` | Abonnements, j'aime, commentaires, listes | oui |
| `03-chansons.sql` | Notes des chansons | oui |
| `04-ameliorations.sql` | Notifications, messages, Pépite de la semaine | oui |
| `05-reponses-commentaires.sql` | Réponses aux commentaires, j'aime sur commentaires | oui |
| `06-comptes-demo.sql` | Membres de démonstration (facultatif) | à vérifier |
| `07-temps-reel.sql` | Messages et notifications en direct | à vérifier |
| `08-grande-mise-a-jour.sql` | Premier pas, modification du profil, notifications téléphone, mentions, modération, erreurs | à vérifier |
| `09-corriger-demo.sql` | Retire « Démo » des vrais membres (sans risque, rejouable) | à vérifier |
| `10-lancement.sql` | Contact, suppression de compte, blocage, anti-spam, annonces | à vérifier |
| `11-invitations.sql` | Liens d'invitation (parrainage) | non (à faire) |
| `12-pseudos-modifiables.sql` | Changement de pseudo, anciennes adresses et mentions conservées | non (à faire) |
| Aucun (visuel) | Mise en page du profil et icônes | Aucun SQL à exécuter |
| Aucun (visuel) | Boutons de recommandation et de favoris | Aucun SQL à exécuter |
| Aucun (performance) | Chargement parallèle des pages album | Aucun SQL à exécuter |
| Aucun (rappel d'installation) | Un rappel par session de navigation, pour les membres connectés comme les visiteurs | Aucun SQL à exécuter |
| Aucun (partage mobile) | Préparer l'image avant le partage natif et proposer aussi son téléchargement direct | Aucun SQL à exécuter |
| Aucun (Classements) | Genres, menu des pays, nouveautés et réserve en cas de panne de Deezer | Aucun SQL à exécuter |
| Aucun (Studio) | Retirer les pays en double et les tops des années passées | Aucun SQL à exécuter |
| Aucun (Studio) | Résoudre un top pays directement par son ID Deezer et renouveler le cache des affiches | Aucun SQL à exécuter |
| Aucun (Studio) | Créer et partager une affiche de question de note avec recherche libre d'album, titre ou artiste | Aucun SQL à exécuter |
| Aucun (Studio) | Créer une affiche demandant le titre préféré d'un artiste, avec 4 à 6 pochettes | Aucun SQL à exécuter |
| Aucun (visuel) | Adapter le design de la question du titre préféré au style sombre et aux accents verts inspirés de Spotify | Aucun SQL à exécuter |
| Aucun (interface) | Masquer les barres des carrousels et indiquer le défilement horizontal par une flèche | Aucun SQL à exécuter |
| Aucun (performance) | Lancer en parallèle les lectures Deezer et sociales du fil, et éviter les recherches pour les avis masqués | Aucun SQL à exécuter |
| Aucun (performance) | Regrouper les données sociales du fil en une passe | Aucun SQL à exécuter |
| Aucun (performance) | Afficher le fil sans attendre le chargement Deezer du bandeau d’accueil | Aucun SQL à exécuter |
| Aucun (interface) | Empêcher le débordement horizontal du cadre et de la barre latérale | Aucun SQL à exécuter |
| Aucun (configuration locale) | Connexion Supabase via `.env.local` | Aucun SQL à exécuter |
| Aucun (diagnostic mobile) | Une ancienne règle mobile ramenait le bas de la barre Comments de 56 à 12 px; sélecteur plus précis ajouté | Aucun SQL à exécuter |
| Aucun (performance Classements) | Ne pas précharger les classements de genre non demandés | Aucun SQL à exécuter |
| Aucun (interface authentification) | Refonte responsive de connexion, inscription et récupération | Aucun SQL à exécuter |
| Aucun (interface commentaires) | Fenêtre compacte, réponses reliées et saisie adaptée au clavier mobile | Aucun SQL à exécuter |
| Aucun (interface commentaires) | Espacement régulier des fils, sans étirement des commentaires | Aucun SQL à exécuter |
| Aucun (interface mobile) | Garder la barre de rédaction visible en bas de la fenêtre Comments | Aucun SQL à exécuter |
| Aucun (performance commentaires) | Afficher immédiatement la saisie et paralléliser les lectures indépendantes | Aucun SQL à exécuter |
| Aucun (visuel) | Remplacer le dégradé vert derrière les pochettes par un fond neutre | Aucun SQL à exécuter |
| Aucun (visuel) | Neutraliser le fond dégradé du cadre vertical des pochettes dans le fil | Aucun SQL à exécuter |
| Aucun (interface mobile) | Afficher les images des publications de bord à bord | Aucun SQL à exécuter |
| Aucun (interface mobile) | Réduire l'espace autour des images carrées du fil et supprimer leur cadre vertical | Aucun SQL à exécuter |
| Aucun (interface mobile) | Garder le champ et l'envoi du commentaire au-dessus de la barre système, malgré les règles mobiles héritées | Aucun SQL à exécuter |
| Aucun (interface mobile) | Conversation façon WhatsApp : en-tête, fil défilant et saisie au-dessus du clavier | Aucun SQL à exécuter |
| Aucun (interface mobile) | Espacement de défilement pour éviter que la saisie masque la fin du fil | Aucun SQL à exécuter |
| Aucun (interface mobile) | Caler la conversation sur le clavier uniquement quand il est ouvert | Aucun SQL à exécuter |
| Aucun (interface mobile) | Empêcher le décalage de 66 px de la barre de saisie de recouvrir les derniers messages | Aucun SQL à exécuter |
| Aucun (interface mobile) | Réalignement de la barre du haut pour les visiteurs | Aucun SQL à exécuter |
| Aucun (interface mobile) | Icône de changement de thème près de la recherche | Aucun SQL à exécuter |
| `13-suppressions.sql` | Supprimer un message, une notification, vider une conversation | oui (confirmé avec le fichier 14) |
| `14-video-queue.sql` et `15-video-review.sql` | Anciens scripts vidéo ; retirés du dépôt, ne plus exécuter | retirés |
| Aucun (Studio) | Affiche Top 10 | Aucun SQL à exécuter |
| Aucun (Studio) | Vidéos « Ta note ? » et duel | Aucun SQL à exécuter |
| Aucun (interface) | Flèche « descendre » dans les conversations | Aucun SQL à exécuter |
| Aucun (Google, chargement, Deezer) | Plan du site, descriptions, écrans de chargement | Aucun SQL à exécuter |
| Aucun (Deezer) | Plus de pays dans les tops | Aucun SQL à exécuter |
| `16-retirer-videos.sql` | Supprimer les anciennes fonctions et tables vidéo (après avoir vidé le bucket dans Storage) | à exécuter |
| `17-messages-abonnement-mutuel.sql` | Réserver la lecture et l'envoi des messages aux membres qui se suivent mutuellement | à exécuter |
| `18-enregistrer-avis.sql` | Enregistrer des avis et les retrouver dans le menu « Enregistrés » | à exécuter |
| `19-masquer-publications.sql` | « Masquer cette publication » | table présente (vérifié le 22 décembre 2026) |
| `20-fermer-commentaires.sql` | Désactiver ou activer les commentaires d'une publication | exécuté (vérifié le 22 décembre 2026) |
| `21-options-conversation.sql` | Couper les notifications d'une conversation, la supprimer seulement pour soi | exécuté (table et droits vérifiés le 23 décembre 2026) |
| Aucun (hébergement Cloudflare) | Adaptateur OpenNext et configuration du Worker | Aucun SQL à exécuter |
| Aucun (hébergement Cloudflare) | Activer le réglage requis pour la commande Preview Wrangler | Aucun SQL à exécuter |
| Aucun (profil) | Consulter les listes d'abonnés et d'abonnements | Aucun SQL à exécuter |
| Aucun (inscription) | Proposer l'installation de Pépite sur téléphone en fin de bienvenue | Aucun SQL à exécuter |
| Aucun (interface) | Croix à la place de l'icône corbeille des conversations et rappel d'activation des notifications | Aucun SQL à exécuter |
| Aucun (Studio) | Traduire le texte de publication selon la langue du pays sélectionné | Aucun SQL à exécuter |
| Aucun (connexion) | Aider à ouvrir Pépite hors des navigateurs intégrés Instagram/TikTok | Aucun SQL à exécuter |
| Aucun (apparence) | Réduire les ombres, animations décoratives et effets de survol sans changer la mise en page | Aucun SQL à exécuter |
| Aucun (navigation) | Afficher la couleur active des liens de profil encore présents dans le menu | Aucun SQL à exécuter |
| Aucun (navigation) | Retirer « Mes albums » du menu latéral sans supprimer la section du profil | Aucun SQL à exécuter |
| Aucun (sécurité) | Mettre Next.js à jour en version 16.4.6 et activer les rappels de mise à niveau | Aucun SQL à exécuter |
| Aucun (Studio) | Choisir le français, l'anglais ou l'espagnol des affiches et vidéos ; modifier la question et la consigne des duels | Aucun SQL à exécuter |
| Aucun (Studio) | Rechercher et choisir les albums ou titres à inclure dans les vidéos | Aucun SQL à exécuter |
| Aucun (langues) | Traduire les liens du profil, la suppression de compte et les membres bloqués | Aucun SQL à exécuter |
| Aucun (langues) | Traduire le premier accueil après inscription et les erreurs du formulaire | Aucun SQL à exécuter |
| Aucun (langues) | Traduire le fil d'avis, les commentaires, le partage et leurs erreurs | Aucun SQL à exécuter |
| Aucun (langues) | Traduire les tendances, le pays et les actions des bandeaux de l'accueil | Aucun SQL à exécuter |
| Aucun (publications) | Permettre à l'auteur de supprimer une publication depuis sa carte | Aucun SQL à exécuter |
| Aucun (Deezer) | Renouveler régulièrement les liens de pré-écoute signés pour éviter leur expiration en cache | Aucun SQL à exécuter |
| Aucun (recherche) | Moderniser la barre et ajouter l’effacement de la saisie | Aucun SQL à exécuter |
| Aucun (recherche) | Ajouter les filtres Titres, Albums, Playlists et Artistes | Aucun SQL à exécuter |
| Aucun (recherche) | Séparer visuellement les filtres de la liste de résultats | Aucun SQL à exécuter |
| Aucun (recherche) | Renforcer le contraste et l'état sélectionné des filtres | Aucun SQL à exécuter |
| Aucun (domaine) | Remplacer l'ancien domaine Vercel sur les affiches, SEO, notifications et configuration Android | Aucun SQL à exécuter |
| Aucun (partage mobile) | Afficher les choix de partage dans un panneau adapté à l'écran du téléphone | Aucun SQL à exécuter |
| Aucun (visuel) | Nouvelle identité visuelle : vert du logo, jaune « pépite », titres condensés | Aucun SQL à exécuter |
| Aucun (visuel) | Images de partage (aperçus de liens et story d'un avis) au nouveau style | Aucun SQL à exécuter |
| Aucun (visuel) | Couleurs noir et vert du logo, site noir par défaut | Aucun SQL à exécuter |
| Aucun (Studio) | Affiches, carrousels et vidéos au noir et vert | Aucun SQL à exécuter |
| Aucun (messagerie) | Messagerie en deux colonnes, version simple sur téléphone | Aucun SQL à exécuter |
| Aucun (partage d'avis) | Intégrer le partage de l'affiche verticale au bouton « Partager » et garder le lien à part | Aucun SQL à exécuter |
| Aucun (interface) | Présenter les actions des avis façon Facebook, sans action de repartage | Aucun SQL à exécuter |
| Aucun (commentaires) | Mentionner l'auteur, aligner les « J'aime » et ajouter des émojis rapides | Aucun SQL à exécuter |
| Aucun (horodatage) | Afficher les temps relatifs en format compact, par exemple « 3j » ou « 11h » | Aucun SQL à exécuter |
| Aucun (commentaires mobiles) | Ouvrir les commentaires dans une feuille animée, défilante et avec saisie fixe | Aucun SQL à exécuter |
| Aucun (commentaires mobiles) | Corriger le défilement tactile de la liste de commentaires | Aucun SQL à exécuter |
| Aucun (commentaires) | Synchroniser visuellement et en base les cœurs et compteurs | Aucun SQL à exécuter |
| Aucun (commentaires mobiles) | Éviter les zones de défilement imbriquées qui bloquent le geste | Aucun SQL à exécuter |
| Aucun (Deezer) | Distinguer les singles des albums dans les classements et les avis | Aucun SQL à exécuter |
| Aucun (lecture) | Lancer un extrait Deezer depuis une publication du fil | Aucun SQL à exécuter |

La fonction multilingue (français, anglais et espagnol) ne modifie pas la base
Supabase : aucune requête SQL n’est à exécuter pour la langue. La détection par
pays utilise Vercel ; en développement local, le navigateur reste prioritaire
et l'espagnol se choisit dans les réglages.

Remplacer « à vérifier » par « oui » une fois confirmé. Pour vérifier, dans
Supabase, **Table Editor** :
- fichier 01 : les tables `profiles` et `reviews` existent
- fichier 02 : la table `follows` existe
- fichier 03 : la table `reviews` a une colonne `track_id`
- fichier 04 : la table `notifications` existe
- fichier 05 : la table `comment_likes` existe
- fichier 06 : des membres marqués « Démo » apparaissent sur l'accueil
- fichier 07 : dans Database > Publications > supabase_realtime, les tables
  `messages` et `notifications` sont cochées
- fichier 08 : les tables `push_subscriptions` et `errors` existent
- fichier 10 : les tables `blocks`, `contact_messages` et `announcements` existent
- fichier 11 : la table `referrals` existe

Les clés Supabase (URL du projet et clé publishable) ne sont **jamais** dans ce
dépôt. Elles sont dans les réglages du projet Vercel (Environment Variables) et
dans le fichier `.env.local` sur l'ordinateur. À garder aussi en lieu sûr.

## Prochaines étapes

- [ ] Page album : avec un compte, publier, modifier puis supprimer une note, et essayer Favoris, Recommander et le vote de la semaine
- [x] Fichiers SQL 01 à 05 exécutés (vérifiés le 1er novembre 2026)
- [x] Nouvelle interface en ligne (pull request n°11)
- [ ] Confirmer que `06-comptes-demo.sql` a bien marché (membres « Démo » sur l'accueil)
- [ ] Exécuter `07-temps-reel.sql` (si ce n'est pas fait), puis `08-grande-mise-a-jour.sql` (nécessaire pour enregistrer les changements de profil)
- [x] Clés de notification : la publique dans `.env.local`, `VAPID_PRIVATE_KEY` dans Cloudflare
- [x] Notifications sur un vrai téléphone, Pépite fermé (confirmé par le propriétaire le 23 décembre 2026)
- [ ] Vérifier l'encadré « Active les notifications » avec un compte qui ne les a pas, et le son de Pépite sur ordinateur, onglet caché
- [ ] Se mettre administrateur (`is_admin` dans la table `profiles`)
- [ ] Exécuter `10-lancement.sql`, puis `11-invitations.sql`
- [ ] Exécuter `12-pseudos-modifiables.sql` après le fichier 11 (nécessaire pour changer de pseudo et garder les anciens liens)
- [x] `13-suppressions.sql` exécuté (confirmé par l'exécution du fichier 14)
- [x] Configurer les variables locales Supabase dans `.env.local` et relancer `npm run dev`
- [ ] Poursuivre les traductions anglaise et espagnole des pages restantes (albums, messages, notifications, modération et pages d'information)
- [x] Corriger la largeur de l'éditeur de profil sur téléphone et remplacer les icônes de recommandation et de l'année musicale
- [x] Aligner l'icône de recommandation à gauche et colorer les boutons ouverts/sélectionnés
- [x] Réduire l'attente sur les pages album en chargeant Deezer, avis et session en parallèle, sans modifier l'interface
- [x] Réduire les données chargées pour les classements de contributeurs, sans changer l'interface
- [x] Réduire les parcours répétés de données sociales pour les avis, sans changer leur affichage
- [x] Préparer la configuration Android pour le Play Store ; le propriétaire doit encore créer son compte Play Console, sa clé de signature et renseigner l'empreinte dans Vercel
- [x] Garder le nom de l'ami en haut, les messages défilants au milieu et la barre d'écriture au-dessus du clavier, comme WhatsApp
- [x] Garder le cadre fixe sur téléphone et réserver le défilement aux messages
- [x] Éviter que la barre de saisie masque les derniers messages sur téléphone (aucun SQL)
- [x] Empêcher le débordement horizontal de la page bureau (aucun SQL)
- [x] Retirer les doublons Messages et Langue du menu du compte
- [x] Réaligner les commandes du haut sur téléphone pour éviter leur chevauchement
- [x] Masquer la rangée Paramètres / Langue / Thème du haut sur téléphone
- [x] Placer l'icône de thème à côté de la recherche sur téléphone
- [x] Mettre Next.js à jour de 16.4.3 à 16.4.6 et fusionner la mise à niveau dans la PR #96
- [x] Retirer la fonction vidéo du site et préparer son nettoyage dans Supabase
- [ ] Si le bucket vidéo existe : supprimer d'abord les MP4 dans **Storage > weekly-videos**, puis exécuter `16-retirer-videos.sql` dans Supabase
- [ ] Exécuter `17-messages-abonnement-mutuel.sql` dans **Supabase > SQL Editor > Run** après `10-lancement.sql` et `13-suppressions.sql`
- [x] Rendre les compteurs d'abonnés et d'abonnements du profil consultables, avec une liste de profils cliquables (aucun SQL)
- [x] Proposer aux nouveaux inscrits d'ajouter Pépite à l'écran d'accueil (aucun SQL)
- [x] Remplacer l'icône de suppression de conversation par une croix et rappeler l'activation des notifications (aucun SQL)
- [x] Traduire le texte copié dans le Studio selon la langue du pays choisi (aucun SQL)
- [x] Aider les visiteurs venant d'Instagram/TikTok à ouvrir Pépite dans Chrome ou Safari (aucun SQL)
- [x] Traduire le fil d'avis et la conversation de commentaires en français, anglais et espagnol (aucun SQL)
- [x] Traduire les rubriques de tendances de l'accueil, leur pays et leurs commandes (aucun SQL)
- [x] Permettre la suppression sécurisée de sa publication depuis la carte du fil (aucun SQL)
- [x] Renouveler les URL Deezer de pré-écoute avant leur expiration (aucun SQL)
- [x] Moderniser la barre de recherche Pépite et ajouter l’effacement de la saisie (aucun SQL)
- [x] Ajouter les filtres Titres, Albums, Playlists et Artistes à la recherche (aucun SQL)
- [x] Corriger le chevauchement des filtres avec la liste de résultats (aucun SQL)
- [x] Renforcer la visibilité des filtres et de leur état sélectionné (aucun SQL)
- [x] Mettre à jour le domaine Pépite vers `https://pepite-music.com` dans les affiches, liens du site et configuration Android
- [x] Éviter le préchargement automatique des six autres classements de genre, qui entraînait des chargements Deezer inutiles (aucun SQL)
- [x] Refaire les formulaires et l'en-tête des pages d'authentification sans toucher aux actions Supabase (aucun SQL)
- [x] Refaire visuellement la fenêtre de commentaires tout en gardant les réponses, likes, mentions et suppressions (aucun SQL)
- [x] Aligner les fils de commentaires en haut avec 12 px d'espacement, sans étirer parents et réponses (aucun SQL)
- [x] Épingler la barre de rédaction en bas de la fenêtre Comments sur téléphone (aucun SQL)
- [x] Afficher la rédaction sans attendre la liste de commentaires (aucun SQL)
- [x] Retirer le dégradé vert de fond des pochettes (aucun SQL)
- [x] Neutraliser le fond vert visible autour des pochettes du fil (aucun SQL)
- [x] Afficher les pochettes des publications sur toute la largeur de l'écran mobile (aucun SQL)
- [x] Réduire l'espace autour des images du fil sur téléphone (aucun SQL)
- [x] Garder la barre de saisie des commentaires visible au-dessus de la barre système (aucun SQL)
- [x] Afficher correctement les options de partage sur téléphone (aucun SQL)
- [x] Intégrer l'affiche d'un avis dans « Partager » et retirer le bouton story séparé (aucun SQL)
- [x] Garder le pouce « J’aime », présenter les actions d'avis façon Facebook et retirer l'icône de repartage (aucun SQL)
- [x] Présenter les commentaires avec réponses en retrait, mention de l'auteur et émojis rapides (aucun SQL)
- [x] Masquer les commentaires sous les avis jusqu'au clic sur l'icône commentaire (aucun SQL)
- [x] Afficher les heures de publication et autres temps relatifs en format compact (aucun SQL)
- [x] Afficher les commentaires dans une feuille mobile animée comme sur Instagram (aucun SQL)
- [x] Corriger le défilement vertical des commentaires dans la feuille mobile (aucun SQL)
- [x] Synchroniser les cœurs de commentaires et leurs compteurs avec la confirmation serveur (aucun SQL)
- [x] Garder les réponses imbriquées dans l'unique zone de défilement (aucun SQL)
- [x] Ne plus compter les singles comme albums et diriger leur note vers le titre (aucun SQL)
- [x] Retirer les singles du classement des albums pour les tendances pays/monde (aucun SQL)
- [x] Ajouter un bouton d’extrait sur les publications, album ou titre (aucun SQL)
- [x] Afficher le fil d’accueil sans attendre les données Deezer du bandeau (aucun SQL)
- [x] Ajouter la configuration `previews` requise par l’aperçu Workers Builds (aucun SQL)
- [x] Exclure les singles du classement d'albums même quand Deezer omet leur type dans les pistes (aucun SQL)
- [x] Présenter comme avis de titre les anciens avis enregistrés sur un single (aucun SQL)
- [x] Ajouter au Studio une affiche partageable « Tu lui donnes combien ? » avec recherche libre de pochettes d'albums, titres et artistes (aucun SQL)
- [x] Préparer les affiches uniques du Studio avant le toucher pour que le partage natif fonctionne sur téléphone (aucun SQL)
- [x] Inviter tous les visiteurs, y compris les membres connectés, une fois par visite à installer Pépite, avec instructions par appareil (aucun SQL)
- [x] Fiabiliser le partage d'image sur mobile : préparer l'image avant le partage natif et proposer aussi son téléchargement direct (aucun SQL)
- [x] Accélérer les fils d'avis sans modifier leur affichage : lancer les requêtes Deezer/sociales en parallèle et éviter les albums masqués (aucun SQL)
- [x] Ajouter au Studio une affiche « Ton titre préféré de… ? » avec 4 à 6 titres populaires et leurs pochettes (aucun SQL)
- [x] Reprendre pour cette affiche le design Spotify : fond sombre, cartes arrondies et accents verts (aucun SQL)
- [x] Retirer les barres de défilement visibles des rangées et garder une flèche tactile pour avancer (aucun SQL)
- [x] Corriger le décalage en bas de la conversation mobile quand le clavier est fermé (aucun SQL)
- [x] Empêcher la barre de saisie de remonter par-dessus les derniers messages sur téléphone (aucun SQL)
- [ ] Exécuter `18-enregistrer-avis.sql` dans **Supabase > SQL Editor > Run** pour activer les avis enregistrés
- [x] `19-masquer-publications.sql` : la table existe dans Supabase (vérifié le 22 décembre 2026)
- [x] Exécuter `20-fermer-commentaires.sql` (vérifié le 22 décembre 2026)
- [x] Messages : le message envoyé reste au-dessus de la barre (confirmé par le propriétaire le 23 décembre 2026)
- [x] Exécuter `21-options-conversation.sql` (vérifié le 23 décembre 2026)
- [ ] Sons : essayer avec deux comptes, sur ordinateur, Android et iPhone
- [ ] Menu « ••• » des conversations : essayer avec deux comptes (couper les notifications, supprimer pour moi, supprimer pour nous deux, bloquer)
- [ ] Messages : vérifier sur un vrai téléphone que le clavier reste ouvert après l'envoi
- [ ] Commentaires façon TikTok / Instagram (en ligne depuis la PR #172) : essayer avec un compte (écrire, répondre, supprimer, aimer) sur téléphone
- [ ] Après la mise en ligne de `fix/moins-de-requetes-supabase`, vérifier dans Supabase que les requêtes baissent nettement, avant le 13 janvier 2027
- [ ] Cloudflare : bloquer les robots d'IA (**Security > Bots**), sans bloquer Google
- [ ] Le bloc « Tendances » manque parfois sur l'accueil en ligne quand Deezer ne répond pas : à étudier
- [ ] Après la mise en ligne, essayer le menu « ⋯ » avec un compte : modifier, désactiver les commentaires, masquer, ne plus suivre, signaler, supprimer un avis d'essai
- [x] Application Android : adresse `com.adamscfa.pepite://auth/callback` ajoutée dans Supabase (vérifié le 23 décembre 2026)
- [x] Application Android : connexion Google essayée sur un vrai téléphone
- [ ] Application Android : essayer `pepite-essai.apk` sur un vrai téléphone avec un compte (avis, messages, photo de profil, partage, Studio)
- [x] Application Android : projet Firebase `pepite-music` créé
- [x] Application Android : notifications réelles reçues sur un vrai téléphone, avec tous les messages non lus (confirmé le 24 décembre 2026)
- [x] Application Android : clé de signature créée (24 décembre 2026) ; textes et images de la fiche dans `android/fiche/`
- [x] Application Android : version 1.3.0 signée construite, clé sauvegardée et application envoyée à Uptodown (dit par le propriétaire le 24 décembre 2026)
- [ ] Application Android : essayer « Télécharger l'appli » sur un vrai téléphone après la mise en ligne ; ensuite Google Play (12 testeurs, 14 jours)
- [ ] Vérifier la connexion Google : fournisseur activé et identifiants Google corrects dans Supabase ; URI `/auth/v1/callback` exacte dans Google Cloud ; adresse du site + `/auth/callback` autorisée dans Supabase
- [x] E-mails envoyés par Brevo, modèles en français (vérifié le 1er novembre 2026)
- [ ] Ajouter `CRON_SECRET` et `SUPABASE_SERVICE_ROLE_KEY` dans Vercel (README)
- [ ] Faire relire les pages Confidentialité et Conditions par un juriste afin de vérifier les règles applicables aux pays visés
- [ ] Quand assez de vrais membres sont inscrits : exécuter `demo-supprimer.sql`
- [ ] Cloudflare : confirmer qu'un build neuf de la PR #129 utilise
      `npm run cf:build` et génère `.open-next/worker.js`. Le bouton « Retry
      build » sur #efbcc doit prendre les commandes enregistrées actuellement.
      Après réussite, vérifier `/studio/image`. Renseigner les variables
      `NEXT_PUBLIC_…` dans les paramètres de build et les secrets dans les
      paramètres du Worker.
- [ ] Après fusion et déploiement du correctif CSS, vérifier sur téléphone que
      la barre de commentaire reste entièrement visible au-dessus des commandes
      du navigateur et du téléphone.
- [ ] Cloudflare : l'erreur 1102 persistante est `Worker exceeded CPU time
      limit`. Le compte est sur Workers Free (10 ms CPU/requête); passer à
      Workers Paid (minimum 5 USD/mois, 30 s CPU par défaut), puis vérifier
      **Workers > pepite-music > Settings > CPU Limits**. La facturation
      supplémentaire dépend du volume de requêtes et du CPU consommé.
- [x] Confirmer le retour d'accès à `pepite-music.com` après l'erreur « site inaccessible ».
- [ ] Après déploiement, vérifier sur téléphone que le dernier message de la
      conversation reste entièrement visible au-dessus de la barre de saisie.
- [ ] DNS Cloudflare : vérifier **DNS > Records** sur `pepite-music.com`.
      Le nom de domaine doit avoir un enregistrement DNS actif (CNAME du domaine
      racine vers le Worker ou l'enregistrement personnalisé créé par
      **Workers > Domains & Routes**), orange ou gris selon le souhait, puis
      tester l'URL dans une navigation privée.
- [ ] Vercel : le contrôle de déploiement indique « Account is blocked ».
      Le propriétaire doit consulter l'avis Vercel et demander le déblocage
      auprès de leur assistance; aucune modification du dépôt ne peut lever
      ce blocage de compte.
- [ ] Les notifications automatiques du lundi et du jeudi sont encore définies
      dans `vercel.json`; configurer leur remplacement Cloudflare avant de
      compter sur elles pendant l'hébergement Cloudflare.
- [ ] Traduire les pages encore en français : album, titre, artiste, avis, liste, invitation, messages, notifications, année en musique, réinitialisation du mot de passe, pages légales et pages d'administration (Modération, Tableau de bord, Studio)
- [ ] Vérifier que le Studio en ligne permet toujours de préparer et télécharger
      les carrousels d'albums, de titres et d'artistes
- [ ] Après publication, enregistrer une vidéo « Ta note ? » et une vidéo duel
      depuis le Studio (sur ordinateur avec Chrome, puis sur téléphone), en
      vérifiant la recherche et la sélection manuelle d'albums ou de titres
- [ ] Après publication, essayer l'affiche Top 10 du Studio (au moins un top
      Côte d'Ivoire en titres, un top de pays en albums et un Top Monde en artistes)
- [ ] Après publication, tester l'affiche « Tu lui donnes combien ? » dans le
      Studio avec un album, un titre et un artiste, sur ordinateur et téléphone
- [ ] Après publication, essayer l'affiche « Ton titre préféré de… ? » avec
      plusieurs artistes et les choix de 4, 5 et 6 titres, sur ordinateur et téléphone
- [ ] Après publication, vérifier les affiches et vidéos dans les trois langues,
      ainsi que les textes personnalisés des duels de titres et d'albums
- [ ] Quand le site répondra correctement sur Cloudflare, vérifier les URL de
  redirection de connexion dans **Supabase > Authentication > URL Configuration**
  et l'adresse d'expédition dans Brevo.
- [ ] Google Search Console : la balise de vérification est sur le site
      (`verification` dans `app/layout.tsx`, 12 novembre 2026). Reste à cliquer
      sur **Valider**, puis envoyer `sitemap.xml` dans **Sitemaps**
- [x] Nouvelle identité visuelle : vérifier le profil, les messages, les notifications et les
      commentaires avec un compte connecté, puis fusionner `design/identite-pepite` (aucun SQL)
- [ ] (idées à ajouter ici)
- [ ] Images de partage : après la mise en ligne, envoyer un lien d'avis et un lien d'album sur
  WhatsApp pour vérifier l'aperçu.
- [x] Couleurs noir et vert : vérifier profil, messages et notifications avec un compte connecté,
  puis fusionner `design/noir-et-vert` (aucun SQL).
- [ ] Après la mise en ligne de `fix/classements-et-nouveautes` : vérifier les nouveautés sur Explorer et le
  thème « Sorties de la semaine » du Studio
- [ ] Studio : après la mise en ligne de `fix/studio-pays-en-double`, préparer une affiche France et une
  affiche « Belgique 2026 » avec le compte admin
- [x] Classements et accueil : utiliser le vrai « Top France » de Deezer (`fix/vrai-top-france`, aucun SQL)
- [ ] Après la mise en ligne de `fix/vrai-top-france`, comparer Classements > France avec la playlist
  « Top France » de Deezer
- [ ] Studio noir et vert : essayer un carrousel, une affiche et une vidéo avec le compte admin
  (en ligne depuis la PR #167).
- [ ] Messagerie : essayer l'envoi, la recommandation d'album et la suppression avec un compte
  connecté, sur ordinateur et téléphone (`design/messagerie`, aucun SQL).
- [ ] Deezer : demande d'accord envoyée le 24 décembre 2026 (formulaire Deezer for Business), réponse
  attendue ; refaire le point vers le 14 janvier 2027. Accord écrit nécessaire avant toute monétisation.
- [x] Passer aussi les couleurs de lancement de l'appli Android au noir et vert.

- [ ] Après la mise en ligne de `fix/accueil-leger-et-finitions` : essayer le partage d'une affiche
  et la recherche sur un vrai téléphone, puis renvoyer `sitemap.xml` dans Google Search Console
- [ ] Passer les modèles d'e-mails Supabase au nom « Pépite Music » (fait pour l'appli Android)

## Idées mises de côté

- **Lecteur YouTube intégré** (écouter les titres en entier sur Pépite) : écarté
  le 1er novembre 2026. Gain faible (Pépite sert à noter, pas à écouter ; les
  extraits de 30 s et le bouton YouTube suffisent), coût réel (beaucoup de data
  en 4G, vidéo obligatoirement visible, pas d'écoute écran éteint, clé Google
  limitée à ~100 recherches par jour). À revoir seulement si les membres le
  demandent.

## Reprendre le projet depuis un autre compte

1. Sur claude.ai, relier un compte GitHub qui a accès à ce dépôt
   (Paramètres > Connecteurs > GitHub).
2. Le dépôt est public : n'importe quel compte peut le lire. Pour **modifier**
   le code, le compte GitHub doit être celui d'Adamscfa ou être ajouté comme
   collaborateur (GitHub > dépôt > Settings > Collaborators).
3. Demander à Claude de reprendre le projet `Adamscfa/pepite-music` : il lira ce
   fichier pour savoir où on en est.

## Habitudes de travail

- Les changements se font sur une branche, puis une pull request est fusionnée
  dans `main` (ce qui met le site en ligne sur Vercel).
- Quand un changement demande une modification de la base, il vient avec un
  nouveau fichier `supabase/0X-....sql`, à ajouter au tableau ci-dessus et au
  README.
- Les textes du site, du README et de ce fichier sont en français, simples, pour
  une personne qui n'est pas développeuse.
