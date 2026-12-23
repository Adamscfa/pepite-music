package com.adamscfa.pepite;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;

/** Autorisation, abonnement et son des notifications de l'appli. */
final class Notifications {
    /** Un canal garde ses réglages pour toujours : changer de son demande un nouveau nom. */
    static final String CANAL = "nouveautes";
    static final int DEMANDE = 2;

    private Notifications() {}

    private static SharedPreferences memoire(Context contexte) {
        return contexte.getSharedPreferences("notifications", Context.MODE_PRIVATE);
    }

    static boolean abonne(Context contexte) {
        return memoire(contexte).getBoolean("abonne", false);
    }

    static void abonner(Context contexte, boolean oui) {
        memoire(contexte).edit().putBoolean("abonne", oui).apply();
    }

    /** Heure du dernier message déjà annoncé, pour ne pas réafficher ce que le membre a balayé. */
    static long dernierMessage(Context contexte) {
        return memoire(contexte).getLong("dernierMessage", 0);
    }

    static void retenirMessage(Context contexte, long heure) {
        memoire(contexte).edit().putLong("dernierMessage", heure).apply();
    }

    /** « granted », « denied » ou « default », comme dans un navigateur. */
    static String permission(Activity activite) {
        if (activite.getSystemService(NotificationManager.class).areNotificationsEnabled()) return "granted";
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return "denied";
        boolean dejaDemande = memoire(activite).getBoolean("demande", false);
        // Après deux refus, Android n'affiche plus la question : seuls les réglages du téléphone peuvent l'annuler.
        return dejaDemande && !activite.shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)
                ? "denied" : "default";
    }

    /** Affiche la question d'Android. Renvoie faux s'il n'y a rien à demander. */
    static boolean demander(Activity activite) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU || !permission(activite).equals("default")) return false;
        activite.requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, DEMANDE);
        return true;
    }

    static void questionPosee(Context contexte) {
        memoire(contexte).edit().putBoolean("demande", true).apply();
    }

    static Uri son(Context contexte) {
        // L'adresse contient le nom du son et non son numéro, qui change d'une version à l'autre.
        // Passer par R.raw évite aussi que la version à publier supprime le fichier, le croyant inutile.
        String nom = contexte.getResources().getResourceEntryName(R.raw.nouveaute);
        return Uri.parse("android.resource://" + contexte.getPackageName() + "/raw/" + nom);
    }

    static void creerCanal(Context contexte) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationChannel canal = new NotificationChannel(
                CANAL, contexte.getString(R.string.canal), NotificationManager.IMPORTANCE_HIGH);
        canal.setSound(son(contexte), new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build());
        canal.enableVibration(true);
        contexte.getSystemService(NotificationManager.class).createNotificationChannel(canal);
    }
}
