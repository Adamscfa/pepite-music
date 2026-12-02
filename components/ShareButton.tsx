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
  const [shareUrl, setShareUrl] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (shareUrl && !dialog.open) dialog.showModal();
    else if (!shareUrl && dialog.open) dialog.close();
  }, [shareUrl]);

  function closeDialog() {
    setShareUrl("");
    setCopied(false);
    setCopyFailed(false);
    setImageShareFailed(false);
  }

  async function shareImage() {
    if (!imagePath || sharingImage) return;
    setSharingImage(true);
    setImageShareFailed(false);
    try {
      const response = await fetch(imagePath, { cache: "no-store" });
      if (!response.ok) throw new Error(`Image share returned ${response.status}`);
      const file = new File([await response.blob()], "pepite-avis.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] }).catch((error: unknown) => {
          if (error instanceof DOMException && error.name !== "AbortError") throw error;
          if (!(error instanceof DOMException)) throw error;
        });
      } else {
        const objectUrl = URL.createObjectURL(file);
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = file.name;
        link.click();
        URL.revokeObjectURL(objectUrl);
      }
    } catch {
      setImageShareFailed(true);
    } finally {
      setSharingImage(false);
    }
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
          setShareUrl(url);
        }}
      >
        {compact && <Icon name="shareArrow" size={22} />}
        <span className={compact ? "action-label" : undefined}>{t(locale, "shareButtonLabel")}</span>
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
            ×
          </button>
        </div>
        {imagePath && !imageFailed && (
          <div className="share-sheet-poster">
            <button
              type="button"
              className="share-sheet-preview"
              aria-label={t(locale, "shareImageLabel")}
              disabled={sharingImage}
              onClick={() => void shareImage()}
            >
              <img src={imagePath} alt="" onError={() => setImageFailed(true)} />
            </button>
            <p>{sharingImage ? t(locale, "shareImagePreparing") : t(locale, "shareImageLabel")}</p>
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
