package com.adamscfa.pepite;

import android.app.PendingIntent;
import android.content.Intent;
import android.net.Uri;
import android.util.Log;
import android.webkit.CookieManager;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.app.Person;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.List;
import java.util.Map;

/**
 * Le site envoie un simple « réveil », sans contenu. L'appli demande alors au site
 * ce qu'il y a de neuf, avec la session du membre, puis affiche la notification.
 */
public final class Reveil extends FirebaseMessagingService {
    private static final String NOUVEAUTES = MainActivity.ACCUEIL + "api/push/latest";

    @Override
    public void onMessageReceived(RemoteMessage message) {
        if (!Notifications.abonne(this)) return;
        String titre = getString(R.string.nom);
        String texte = getString(R.string.du_nouveau);
        String chemin = "/";
        String etiquette = "pepite";
        try {
            JSONObject nouveaute = new JSONObject(demander());
            titre = nouveaute.optString("title", titre);
            texte = nouveaute.optString("body", texte);
            chemin = nouveaute.optString("url", chemin);
            etiquette = nouveaute.optString("tag", etiquette);
            if (afficherConversations(nouveaute.optJSONArray("conversations"), etiquette)) return;
        } catch (IOException | JSONException e) {
            // Pas de réseau : on garde le message par défaut.
            Log.w("Pepite", "Nouveauté illisible", e);
        }
        afficher(etiquette, preparer(chemin)
                .setContentTitle(titre)
                .setContentText(texte)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(texte)));
    }

    /**
     * Une notification par personne, avec tous ses messages non lus. Renvoie vrai si la nouveauté
     * du moment est l'un de ces messages, et n'a donc plus besoin de sa propre notification.
     */
    private boolean afficherConversations(JSONArray conversations, String nouveaute) throws JSONException {
        if (conversations == null) return false;
        boolean comprise = false;
        long dejaVu = Notifications.dernierMessage(this);
        long dernier = dejaVu;
        // De la plus ancienne à la plus récente : la dernière affichée se place en haut.
        for (int i = conversations.length() - 1; i >= 0; i--) {
            JSONObject conversation = conversations.getJSONObject(i);
            JSONArray messages = conversation.getJSONArray("messages");
            String etiquette = conversation.getString("tag");
            long heure = messages.getJSONObject(messages.length() - 1).getLong("at");
            boolean duMoment = etiquette.equals(nouveaute);
            comprise |= duMoment;
            if (heure <= dejaVu && !duMoment) continue;
            dernier = Math.max(dernier, heure);

            Person personne = new Person.Builder().setName(conversation.getString("title")).build();
            NotificationCompat.MessagingStyle fil =
                    new NotificationCompat.MessagingStyle(new Person.Builder().setName(getString(R.string.moi)).build());
            for (int m = 0; m < messages.length(); m++) {
                JSONObject message = messages.getJSONObject(m);
                fil.addMessage(message.getString("text"), message.getLong("at"), personne);
            }
            afficher(etiquette, preparer(conversation.getString("url"))
                    .setCategory(NotificationCompat.CATEGORY_MESSAGE)
                    .setWhen(heure)
                    .setNumber(messages.length())
                    .setStyle(fil));
        }
        Notifications.retenirMessage(this, dernier);
        return comprise;
    }

    private String demander() throws IOException {
        CookieManager cookies = CookieManager.getInstance();
        HttpURLConnection lien = (HttpURLConnection) new URL(NOUVEAUTES).openConnection();
        try {
            lien.setConnectTimeout(8000);
            lien.setReadTimeout(8000);
            lien.setUseCaches(false);
            lien.setInstanceFollowRedirects(false);
            String session = cookies.getCookie(NOUVEAUTES);
            if (session != null) lien.setRequestProperty("Cookie", session);
            if (lien.getResponseCode() != 200) throw new IOException("Réponse " + lien.getResponseCode());
            // Le site renouvelle parfois la session : sans garder la nouvelle, le membre serait déconnecté.
            for (Map.Entry<String, List<String>> entete : lien.getHeaderFields().entrySet()) {
                if (!"Set-Cookie".equalsIgnoreCase(entete.getKey())) continue;
                for (String cookie : entete.getValue()) cookies.setCookie(NOUVEAUTES, cookie);
                cookies.flush();
            }
            try (InputStream entree = lien.getInputStream()) {
                ByteArrayOutputStream texte = new ByteArrayOutputStream();
                byte[] tampon = new byte[4096];
                for (int lus; (lus = entree.read(tampon)) > 0; ) texte.write(tampon, 0, lus);
                return texte.toString("UTF-8");
            }
        } finally {
            lien.disconnect();
        }
    }

    private NotificationCompat.Builder preparer(String chemin) {
        // Seulement une page de Pépite.
        boolean interne = chemin.startsWith("/") && !chemin.startsWith("//");
        Intent ouvrir = new Intent(Intent.ACTION_VIEW,
                Uri.parse(MainActivity.ACCUEIL + (interne ? chemin.substring(1) : "")), this, MainActivity.class);
        PendingIntent toucher = PendingIntent.getActivity(this, 0, ouvrir,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        return new NotificationCompat.Builder(this, Notifications.CANAL)
                .setSmallIcon(R.drawable.logo_notification)
                .setColor(getColor(R.color.vert))
                .setContentIntent(toucher)
                .setAutoCancel(true)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setSound(Notifications.son(this)) // Avant Android 8 ; ensuite, c'est le canal qui décide.
                .setDefaults(NotificationCompat.DEFAULT_VIBRATE)
                // Pépite est à l'écran : la page joue déjà le son.
                .setSilent(MainActivity.aLEcran);
    }

    private void afficher(String etiquette, NotificationCompat.Builder notification) {
        Notifications.creerCanal(this);
        NotificationManagerCompat gestionnaire = NotificationManagerCompat.from(this);
        if (gestionnaire.areNotificationsEnabled()) gestionnaire.notify(etiquette, 0, notification.build());
    }
}
