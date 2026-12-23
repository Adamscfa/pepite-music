package com.adamscfa.pepite;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Log;
import android.widget.Toast;

import androidx.core.content.FileProvider;
import androidx.webkit.JavaScriptReplyProxy;

import com.google.firebase.messaging.FirebaseMessaging;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Reçoit les demandes de pont.js : partager, enregistrer, copier ou gérer les notifications. */
final class Pont {
    private static final String AUTORITE = "com.adamscfa.pepite.partage";

    private static final class Demande {
        String action;
        String titre;
        String texte;
        final List<File> fichiers = new ArrayList<>();
        final List<String> types = new ArrayList<>();
    }

    private final Activity activite;
    private final File dossier;
    /** Un seul fil : les morceaux d'un fichier sont écrits dans l'ordre d'arrivée. */
    private final ExecutorService fil = Executors.newSingleThreadExecutor();
    private final Map<Integer, Demande> demandes = new HashMap<>();

    Pont(Activity activite) {
        this.activite = activite;
        dossier = new File(activite.getCacheDir(), "partage");
        fil.execute(() -> vider(dossier));
    }

    void fermer() {
        fil.shutdown();
    }

    void recevoir(String message, JavaScriptReplyProxy reponse) {
        fil.execute(() -> {
            int id = 0;
            try {
                JSONObject json = new JSONObject(message);
                id = json.getInt("id");
                traiter(id, json, reponse);
            } catch (JSONException | IOException | RuntimeException e) {
                demandes.remove(id);
                repondre(reponse, id, false);
            }
        });
    }

    /** Réponse en attente pendant qu'Android demande l'autorisation des notifications. */
    private Runnable apresPermission;

    void permissionRepondue() {
        if (apresPermission != null) apresPermission.run();
        apresPermission = null;
    }

    private void notifications(int id, String quoi, JavaScriptReplyProxy reponse) {
        activite.runOnUiThread(() -> {
            Runnable etat = () -> repondre(reponse, id, true, Notifications.permission(activite));
            switch (quoi) {
                case "etat":
                    etat.run();
                    break;
                case "permission":
                    apresPermission = etat;
                    if (!Notifications.demander(activite)) permissionRepondue();
                    break;
                case "abonner":
                case "jeton":
                    // « jeton » lit l'abonnement existant ; « abonner » en crée un.
                    if (quoi.equals("jeton") && !Notifications.abonne(activite)) {
                        repondre(reponse, id, true, "");
                        break;
                    }
                    FirebaseMessaging.getInstance().getToken().addOnCompleteListener(tache -> {
                        if (tache.isSuccessful()) {
                            Notifications.creerCanal(activite);
                            Notifications.abonner(activite, true);
                        } else {
                            Log.w("Pepite", "Firebase injoignable", tache.getException());
                        }
                        repondre(reponse, id, tache.isSuccessful(), tache.isSuccessful() ? tache.getResult() : "");
                    });
                    break;
                case "desabonner":
                    Notifications.abonner(activite, false);
                    // Même sans réseau, l'appli ignore désormais les réveils.
                    FirebaseMessaging.getInstance().deleteToken();
                    repondre(reponse, id, true, "");
                    break;
                default:
                    repondre(reponse, id, false, "");
            }
        });
    }

    private void traiter(int id, JSONObject json, JavaScriptReplyProxy reponse) throws JSONException, IOException {
        String etape = json.getString("etape");
        if (etape.equals("echec")) {
            annoncer(R.string.echec);
            return;
        }
        if (etape.equals("notifications")) {
            notifications(id, json.getString("quoi"), reponse);
            return;
        }
        if (etape.equals("debut")) {
            Demande nouvelle = new Demande();
            nouvelle.action = json.getString("action");
            nouvelle.titre = json.optString("title");
            String texte = json.optString("text");
            String url = json.optString("url");
            nouvelle.texte = texte.contains(url) ? texte : (texte + "\n" + url).trim();
            demandes.put(id, nouvelle);
            return;
        }
        Demande demande = demandes.get(id);
        if (demande == null) return; // Un morceau précédent a échoué : l'échec est déjà annoncé.
        switch (etape) {
            case "fichier": {
                File sous = new File(dossier, System.currentTimeMillis() + "-" + demande.fichiers.size());
                if (!sous.mkdirs()) throw new IOException("Dossier impossible à créer");
                String nom = json.optString("nom").replaceAll("[^\\w.-]", "_");
                File fichier = new File(sous, nom.replace(".", "").isEmpty() ? "pepite" : nom);
                if (!fichier.createNewFile()) throw new IOException("Fichier impossible à créer");
                demande.fichiers.add(fichier);
                String type = json.optString("type");
                demande.types.add(type.isEmpty() ? "application/octet-stream" : type.split(";")[0]);
                break;
            }
            case "morceau": {
                File fichier = demande.fichiers.get(demande.fichiers.size() - 1);
                try (OutputStream sortie = new FileOutputStream(fichier, true)) {
                    sortie.write(Base64.decode(json.getString("donnees"), Base64.DEFAULT));
                }
                break;
            }
            case "fin":
                demandes.remove(id);
                if (demande.action.equals("copier")) {
                    ClipData copie = ClipData.newPlainText(null, demande.texte);
                    activite.getSystemService(ClipboardManager.class).setPrimaryClip(copie);
                    repondre(reponse, id, true);
                    break;
                }
                // Avant Android 10, enregistrer demanderait une autorisation : on passe par le partage.
                if (demande.action.equals("enregistrer") && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    for (int i = 0; i < demande.fichiers.size(); i++) {
                        enregistrer(demande.fichiers.get(i), demande.types.get(i));
                    }
                    annoncer(R.string.enregistre);
                } else {
                    partager(demande);
                }
                repondre(reponse, id, true);
                break;
            default:
                throw new JSONException("Étape inconnue");
        }
    }

    private void partager(Demande demande) {
        ArrayList<Uri> uris = new ArrayList<>();
        for (File fichier : demande.fichiers) uris.add(FileProvider.getUriForFile(activite, AUTORITE, fichier));

        Intent envoi = new Intent(uris.size() > 1 ? Intent.ACTION_SEND_MULTIPLE : Intent.ACTION_SEND);
        if (uris.isEmpty()) {
            envoi.setType("text/plain");
        } else {
            String type = demande.types.get(0);
            for (String autre : demande.types) if (!autre.equals(type)) type = "*/*";
            envoi.setType(type);
            ClipData apercu = ClipData.newRawUri(null, uris.get(0));
            for (int i = 1; i < uris.size(); i++) apercu.addItem(new ClipData.Item(uris.get(i)));
            envoi.setClipData(apercu);
            envoi.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            if (uris.size() > 1) envoi.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris);
            else envoi.putExtra(Intent.EXTRA_STREAM, uris.get(0));
        }
        if (!demande.texte.isEmpty()) envoi.putExtra(Intent.EXTRA_TEXT, demande.texte);
        if (!demande.titre.isEmpty()) envoi.putExtra(Intent.EXTRA_SUBJECT, demande.titre);
        activite.runOnUiThread(() -> activite.startActivity(Intent.createChooser(envoi, null)));
    }

    @androidx.annotation.RequiresApi(Build.VERSION_CODES.Q)
    private void enregistrer(File fichier, String type) throws IOException {
        ContentResolver medias = activite.getContentResolver();
        ContentValues fiche = new ContentValues();
        fiche.put(MediaStore.MediaColumns.DISPLAY_NAME, fichier.getName());
        fiche.put(MediaStore.MediaColumns.MIME_TYPE, type);
        fiche.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Pépite");
        Uri uri = medias.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, fiche);
        if (uri == null) throw new IOException("Enregistrement refusé");
        try (InputStream entree = new FileInputStream(fichier); OutputStream sortie = medias.openOutputStream(uri)) {
            if (sortie == null) throw new IOException("Enregistrement refusé");
            byte[] tampon = new byte[64 * 1024];
            for (int lus; (lus = entree.read(tampon)) > 0; ) sortie.write(tampon, 0, lus);
        }
    }

    private void repondre(JavaScriptReplyProxy reponse, int id, boolean ok) {
        repondre(reponse, id, ok, "");
    }

    private void repondre(JavaScriptReplyProxy reponse, int id, boolean ok, String valeur) {
        String message = "{\"id\":" + id + ",\"ok\":" + ok + ",\"valeur\":" + JSONObject.quote(valeur) + "}";
        activite.runOnUiThread(() -> reponse.postMessage(message));
    }

    private void annoncer(int texte) {
        activite.runOnUiThread(() -> Toast.makeText(activite, texte, Toast.LENGTH_SHORT).show());
    }

    private static void vider(File fichier) {
        File[] contenu = fichier.listFiles();
        if (contenu != null) for (File enfant : contenu) vider(enfant);
        fichier.delete();
    }
}
