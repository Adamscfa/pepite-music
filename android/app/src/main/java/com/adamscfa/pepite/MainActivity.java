package com.adamscfa.pepite;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Message;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import java.util.Set;

/** La fenêtre de l'appli : elle affiche pepite-music.com, sans navigateur. */
public final class MainActivity extends Activity {
    private static final String HOTE = "pepite-music.com";
    static final String ACCUEIL = "https://" + HOTE + "/";
    private static final String RETOUR_CONNEXION = "com.adamscfa.pepite://auth/callback";
    private static final int CHOIX_FICHIER = 1;

    /** Pépite est ouvert devant le membre. */
    static volatile boolean aLEcran;

    private FrameLayout racine;
    private WebView page;
    private View horsLigne;
    private Pont pont;
    private boolean erreur;
    private boolean connexionEnCours;
    private ValueCallback<Uri[]> choixFichier;

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        racine = new FrameLayout(this);
        // La page s'arrête aux barres du téléphone et au clavier.
        racine.setOnApplyWindowInsetsListener((vue, marges) -> {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                android.graphics.Insets m = marges.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                vue.setPadding(m.left, m.top, m.right, m.bottom);
                return WindowInsets.CONSUMED;
            }
            vue.setPadding(marges.getSystemWindowInsetLeft(), marges.getSystemWindowInsetTop(),
                    marges.getSystemWindowInsetRight(), marges.getSystemWindowInsetBottom());
            return marges.consumeSystemWindowInsets();
        });
        racine.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        setContentView(racine);

        pont = new Pont(this);
        page = creerPage();
        racine.addView(page, plein());
        horsLigne = creerHorsLigne();
        horsLigne.setVisibility(View.GONE);
        racine.addView(horsLigne, plein());

        String adresse = adresseDe(getIntent());
        if (adresse != null) page.loadUrl(adresse);
        else if (etat == null || page.restoreState(etat) == null) page.loadUrl(ACCUEIL);
    }

    private static FrameLayout.LayoutParams plein() {
        return new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private WebView creerPage() {
        WebView vue = new WebView(this);
        // Invisible jusqu'au premier affichage : le logo de lancement reste derrière.
        vue.setAlpha(0f);
        vue.setBackgroundColor(Color.TRANSPARENT);
        WebSettings reglages = vue.getSettings();
        reglages.setJavaScriptEnabled(true);
        reglages.setDomStorageEnabled(true);
        reglages.setMediaPlaybackRequiresUserGesture(false);
        reglages.setSupportMultipleWindows(true);
        reglages.setJavaScriptCanOpenWindowsAutomatically(true);
        reglages.setAllowFileAccess(false);
        reglages.setAllowContentAccess(false);
        reglages.setUserAgentString(reglages.getUserAgentString() + " PepiteApp/" + version());
        vue.setWebViewClient(new Navigation());
        vue.setWebChromeClient(new Fenetres());

        // Le pont n'existe que pour les pages de Pépite, jamais pour un autre site.
        Set<String> origine = Collections.singleton("https://" + HOTE);
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)
                && WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            WebViewCompat.addWebMessageListener(vue, "PepiteAndroid", origine,
                    (source, message, provenance, principale, reponse) -> {
                        if (principale) pont.recevoir(message.getData(), reponse);
                    });
            WebViewCompat.addDocumentStartJavaScript(vue, lire("pont.js"), origine);
        }
        return vue;
    }

    private String version() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (android.content.pm.PackageManager.NameNotFoundException e) {
            throw new IllegalStateException(e);
        }
    }

    private String lire(String nom) {
        try (InputStream entree = getAssets().open(nom)) {
            ByteArrayOutputStream texte = new ByteArrayOutputStream();
            byte[] tampon = new byte[8192];
            for (int lus; (lus = entree.read(tampon)) > 0; ) texte.write(tampon, 0, lus);
            return texte.toString("UTF-8");
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    // ---- Liens ----

    private static boolean estPepite(Uri lien) {
        return "https".equals(lien.getScheme()) && HOTE.equals(lien.getHost());
    }

    /** Page à ouvrir quand l'appli est lancée par un lien, ou null. */
    private static String adresseDe(Intent intention) {
        Uri lien = intention.getData();
        if (lien == null || !Intent.ACTION_VIEW.equals(intention.getAction())) return null;
        if (estPepite(lien)) return lien.toString();
        // Retour de Google : la page du site termine la connexion dans l'appli.
        if (lien.toString().startsWith(RETOUR_CONNEXION + "?")) {
            return ACCUEIL + "auth/callback?" + lien.getEncodedQuery();
        }
        return null;
    }

    @Override
    protected void onNewIntent(Intent intention) {
        super.onNewIntent(intention);
        setIntent(intention);
        String adresse = adresseDe(intention);
        if (adresse == null) return;
        connexionEnCours = false;
        page.loadUrl(adresse);
    }

    /** Ouvre un lien qui sort de Pépite dans l'appli du téléphone qui lui correspond. */
    private void ouvrirDehors(Uri lien) {
        String protocole = lien.getScheme();
        if (protocole == null || protocole.matches("(?i)intent|file|content|javascript|data|blob|about")) return;

        Intent ouverture = new Intent(Intent.ACTION_VIEW, lien);
        // Google refuse la connexion dans la fenêtre d'une appli : elle se fait dans le navigateur, puis revient ici.
        String hote = lien.getHost();
        if (hote != null && hote.endsWith(".supabase.co") && "/auth/v1/authorize".equals(lien.getPath())) {
            Uri.Builder connexion = lien.buildUpon().clearQuery();
            for (String nom : lien.getQueryParameterNames()) {
                connexion.appendQueryParameter(nom,
                        nom.equals("redirect_to") ? RETOUR_CONNEXION : lien.getQueryParameter(nom));
            }
            ouverture.setData(connexion.build());
            // Demande au navigateur une petite fenêtre par-dessus l'appli.
            Bundle session = new Bundle();
            session.putBinder("android.support.customtabs.extra.SESSION", null);
            ouverture.putExtras(session);
            ouverture.putExtra("android.support.customtabs.extra.TOOLBAR_COLOR", getColor(R.color.noir));
            connexionEnCours = true;
        }
        ouverture.addCategory(Intent.CATEGORY_BROWSABLE);
        try {
            startActivity(ouverture);
        } catch (ActivityNotFoundException | SecurityException e) {
            connexionEnCours = false;
            Toast.makeText(this, R.string.aucune_appli, Toast.LENGTH_SHORT).show();
        }
    }

    private final class Navigation extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView vue, WebResourceRequest demande) {
            Uri lien = demande.getUrl();
            if (!demande.isForMainFrame() || estPepite(lien)) return false;
            ouvrirDehors(lien);
            return true;
        }

        @Override
        public void onPageStarted(WebView vue, String url, Bitmap icone) {
            erreur = false;
        }

        @Override
        public void onPageCommitVisible(WebView vue, String url) {
            if (!erreur) montrerPage();
        }

        @Override
        public void onReceivedError(WebView vue, WebResourceRequest demande, WebResourceError detail) {
            if (!demande.isForMainFrame()) return;
            erreur = true;
            racine.setBackgroundResource(R.color.noir);
            page.setVisibility(View.INVISIBLE);
            horsLigne.setVisibility(View.VISIBLE);
        }

        @Override
        public boolean onRenderProcessGone(WebView vue, RenderProcessGoneDetail detail) {
            // Android a arrêté la page pour libérer de la mémoire : on repart proprement.
            racine.removeView(page);
            page.destroy();
            page = creerPage();
            racine.addView(page, 0, plein());
            page.loadUrl(ACCUEIL);
            return true;
        }
    }

    private void montrerPage() {
        horsLigne.setVisibility(View.GONE);
        page.setVisibility(View.VISIBLE);
        page.requestFocus();
        if (page.getAlpha() == 1f) return;
        page.animate().alpha(1f).setDuration(200).withEndAction(() -> racine.setBackgroundResource(R.color.noir));
    }

    private final class Fenetres extends WebChromeClient {
        /** Lien prévu pour un nouvel onglet : on récupère son adresse, sans ouvrir de deuxième fenêtre. */
        @Override
        public boolean onCreateWindow(WebView vue, boolean dialogue, boolean geste, Message resultat) {
            if (!geste) return false;
            WebView passage = new WebView(MainActivity.this);
            passage.setWebViewClient(new WebViewClient() {
                @Override
                public boolean shouldOverrideUrlLoading(WebView temporaire, WebResourceRequest demande) {
                    Uri lien = demande.getUrl();
                    if (estPepite(lien)) page.loadUrl(lien.toString());
                    else ouvrirDehors(lien);
                    racine.post(temporaire::destroy);
                    return true;
                }
            });
            ((WebView.WebViewTransport) resultat.obj).setWebView(passage);
            resultat.sendToTarget();
            return true;
        }

        @Override
        public boolean onShowFileChooser(WebView vue, ValueCallback<Uri[]> retour, FileChooserParams demande) {
            if (choixFichier != null) choixFichier.onReceiveValue(null);
            choixFichier = retour;
            try {
                startActivityForResult(demande.createIntent(), CHOIX_FICHIER);
                return true;
            } catch (ActivityNotFoundException e) {
                choixFichier = null;
                return false;
            }
        }
    }

    @Override
    protected void onActivityResult(int demande, int resultat, Intent donnees) {
        super.onActivityResult(demande, resultat, donnees);
        if (demande != CHOIX_FICHIER || choixFichier == null) return;
        choixFichier.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultat, donnees));
        choixFichier = null;
    }

    @Override
    public void onRequestPermissionsResult(int demande, String[] permissions, int[] reponses) {
        super.onRequestPermissionsResult(demande, permissions, reponses);
        if (demande != Notifications.DEMANDE) return;
        // Réponse vide : la question a été interrompue, pas refusée.
        if (reponses.length > 0) Notifications.questionPosee(this);
        pont.permissionRepondue();
    }

    // ---- Écran « pas de connexion » ----

    private View creerHorsLigne() {
        LinearLayout colonne = new LinearLayout(this);
        colonne.setOrientation(LinearLayout.VERTICAL);
        colonne.setGravity(Gravity.CENTER);
        colonne.setBackgroundResource(R.color.noir);
        int marge = Math.round(24 * getResources().getDisplayMetrics().density);
        colonne.setPadding(marge, marge, marge, marge);

        TextView titre = new TextView(this);
        titre.setText(R.string.hors_ligne_titre);
        titre.setTextColor(Color.WHITE);
        titre.setTextSize(22);
        titre.setGravity(Gravity.CENTER);
        TextView texte = new TextView(this);
        texte.setText(R.string.hors_ligne_texte);
        texte.setTextColor(0xFFA3A8A5);
        texte.setTextSize(16);
        texte.setGravity(Gravity.CENTER);
        texte.setPadding(0, marge / 3, 0, marge);
        Button bouton = new Button(this);
        bouton.setText(R.string.reessayer);
        bouton.setAllCaps(false);
        bouton.setTextColor(getColor(R.color.noir));
        bouton.setBackgroundTintList(android.content.res.ColorStateList.valueOf(getColor(R.color.vert)));
        bouton.setOnClickListener(v -> page.reload());

        LinearLayout.LayoutParams taille = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        colonne.addView(titre, taille);
        colonne.addView(texte, taille);
        colonne.addView(bouton, taille);
        return colonne;
    }

    // ---- Vie de l'appli ----

    @Override
    @SuppressLint("GestureBackNavigation") // Retour géré ici : le nouveau système est coupé dans le manifeste.
    public void onBackPressed() {
        if (page.canGoBack()) page.goBack();
        else moveTaskToBack(true);
    }

    @Override
    protected void onSaveInstanceState(Bundle etat) {
        super.onSaveInstanceState(etat);
        page.saveState(etat);
    }

    @Override
    protected void onResume() {
        super.onResume();
        aLEcran = true;
        page.onResume();
        // Revenu sans avoir fini la connexion Google : on débloque le bouton du site.
        if (connexionEnCours) {
            connexionEnCours = false;
            page.reload();
        }
    }

    @Override
    protected void onPause() {
        aLEcran = false;
        page.onPause();
        CookieManager.getInstance().flush();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        pont.fermer();
        racine.removeView(page);
        page.destroy();
        super.onDestroy();
    }
}
