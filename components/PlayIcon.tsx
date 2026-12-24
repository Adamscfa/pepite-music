// Icône de lecture des extraits : un cercle au trait avec un triangle plein,
// ou deux barres pendant la lecture.
export default function PlayIcon({ playing = false, size = 26 }: { playing?: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      {playing ? (
        <path d="M10 9v6M14 9v6" />
      ) : (
        <path d="M9.8 8.3v7.4a.7.7 0 0 0 1.07.6l5.9-3.7a.7.7 0 0 0 0-1.2l-5.9-3.7a.7.7 0 0 0-1.07.6z" fill="currentColor" stroke="none" />
      )}
    </svg>
  );
}
