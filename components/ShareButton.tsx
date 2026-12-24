"use client";

import { useEffect, useId, useRef, useState } from "react";
import Icon from "./Icon";
import { t } from "@/lib/i18n";
import { useLocale } from "./LocaleProvider";

// path : adresse à partager (par défaut, la page en cours). compact : version icône pour les avis.
export default function ShareButton({
  title,
  path,
  imagePath,
  compact = false,
}: {
  title: string;
  path?: string;
  imagePath?: string;
  compact?: boolean;
}) {
  const locale = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogTitleId = useId();
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [sharingImage, setSharingImage] = useState(false);
  const [imageShareFailed, setImageShareFailed] = useState(false);
  const [preparedImage, setPreparedImage] = useState<{ path: string; file: File; url: string } | null>(null);
  const [shareUrl, setShareUrl] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (shareUrl && !dialog.open) dialog.showModal();
    else if (!shareUrl && dialog.open) dialog.close();
  }, [shareUrl]);

  // L'affiche est lourde (1 à 2 Mo) : elle n'est demandée qu'à l'ouverture du partage,
  // une seule fois, puis réutilisée pour l'aperçu et pour l'envoi.
  const preparedPath = preparedImage?.path;
  useEffect(() => {
    if (!shareUrl || !imagePath || preparedPath === imagePath) return;

    const imageUrl = imagePath;
    const controller = new AbortController();
    async function prepareImage() {
      try {
        const response = await fetch(imageUrl, { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error(`Image share returned ${response.status}`);
        const blob = await response.blob();
        const file = new File([blob], "pepite-avis.png", { type: blob.type || "image/png" });
        if (!controller.signal.aborted) setPreparedImage({ path: imageUrl, file, url: URL.createObjectURL(file) });
      } catch {
        if (!controller.signal.aborted) setImageShareFailed(true);
      }
    }

    void prepareImage();
    return () => controller.abort();
  }, [imagePath, shareUrl, preparedPath]);

  // Libère la mémoire de l'aperçu quand il est remplacé ou que la page change.
  const previewUrl = preparedImage?.url;
  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function closeDialog() {
    setShareUrl("");
    setCopied(false);
    setCopyFailed(false);
    setImageShareFailed(false);
  }

  function downloadImage() {
    if (!imagePath) return;
    const link = document.createElement("a");
    link.href = imagePath;
    link.download = "pepite-avis.png";
    link.target = "_blank";
    link.rel = "noreferrer";
    link.click();
  }

  function shareImage() {
    const file = preparedImage && preparedImage.path === imagePath ? preparedImage.file : null;
    if (!file || sharingImage) return;
    setImageShareFailed(false);

    try {
      if (typeof navigator.share === "function" && navigator.canShare?.({ files: [file] })) {
        setSharingImage(true);
        void navigator.share({
          files: [file],
          title,
          text: shareUrl,
        }).catch((error: unknown) => {
          if (!(error instanceof DOMException && error.name === "AbortError")) {
            setImageShareFailed(true);
          }
        }).finally(() => {
          setSharingImage(false);
        });
        return;
      }
    } catch {
      setImageShareFailed(true);
    }

    downloadImage();
  }

  return (
    <>
      <button
        type="button"
        className={compact ? "action share" : "btn ghost"}
        aria-label={`${t(locale, "shareButtonLabel")}: ${title}`}
        onClick={() => {
          const url = path ? new URL(path, window.location.origin).href : window.location.href;
          setCopied(false);
          setCopyFailed(false);
          setImageShareFailed(false);
          setShareUrl(url);
        }}
      >
        {compact && <Icon name="paperPlane" size={22} />}
        {!compact && <span>{t(locale, "shareButtonLabel")}</span>}
      </button>
      <dialog
        ref={dialogRef}
        className="share-sheet"
        aria-labelledby={dialogTitleId}
        onClose={closeDialog}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDialog();
        }}
      >
        <div className="share-sheet-head">
          <div>
            <h2 id={dialogTitleId}>{t(locale, "shareDialogTitle")}</h2>
            <p>{t(locale, "shareDialogDescription")}</p>
          </div>
          <button type="button" className="share-sheet-close" aria-label={t(locale, "closeShareDialog")} onClick={closeDialog}>
            <Icon name="close" size={20} />
          </button>
        </div>
        {shareUrl && imagePath && !imageFailed && (
          <div className="share-sheet-poster">
            <button
              type="button"
              className="share-sheet-preview"
              aria-label={t(locale, "shareImageLabel")}
              disabled={sharingImage || preparedImage?.path !== imagePath}
              onClick={() => void shareImage()}
            >
              {preparedImage?.path === imagePath && (
                <img src={preparedImage.url} alt="" onError={() => setImageFailed(true)} />
              )}
            </button>
            <p>
              {sharingImage || preparedImage?.path !== imagePath
                ? t(locale, "shareImagePreparing")
                : t(locale, "shareImageLabel")}
            </p>
            <a className="share-sheet-option" href={imagePath} download="pepite-avis.png" target="_blank" rel="noreferrer">
              <Icon name="download" size={20} />
              <span>{t(locale, "downloadShareImage")}</span>
            </a>
          </div>
        )}
        <div className="share-sheet-options">
          <button
            type="button"
            className="share-sheet-option"
            onClick={() => {
              if (typeof navigator.share === "function") {
                void navigator.share({ title, url: shareUrl }).catch(() => {});
              } else {
                window.open(
                  `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(shareUrl)}`,
                  "_self",
                );
              }
              closeDialog();
            }}
          >
            <Icon name="share" size={20} />
            <span>{t(locale, "shareLinkViaDevice")}</span>
          </button>
          <button
            type="button"
            className="share-sheet-option"
            onClick={() => {
              const text = `${title}\n${shareUrl}`;
              window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
              closeDialog();
            }}
          >
            <Icon name="whatsapp" size={20} />
            <span>{t(locale, "shareLinkViaWhatsApp")}</span>
          </button>
          <button
            type="button"
            className="share-sheet-option"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(shareUrl);
                setCopied(true);
                setCopyFailed(false);
              } catch {
                setCopyFailed(true);
              }
            }}
          >
            <Icon name="copy" size={20} />
            <span>{copied ? t(locale, "linkCopiedLabel") : t(locale, "copyShareLink")}</span>
          </button>
        </div>
        {imageShareFailed && <p className="share-sheet-error" role="alert">{t(locale, "shareImageFailed")}</p>}
        {copyFailed && <p className="share-sheet-error" role="alert">{t(locale, "shareCopyFailed")}</p>}
      </dialog>
    </>
  );
}
