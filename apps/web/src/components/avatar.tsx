import { cn } from "./ui";

export type AvatarGender = "female" | "male" | "other" | null | undefined;

type Props = { url?: string | null; name?: string | null; gender?: AvatarGender; size?: number; className?: string };

/**
 * Profile picture. Shows the uploaded photo when there is one; otherwise a friendly
 * illustrated avatar that matches the chosen gender (female, male, or a neutral one).
 */
export function Avatar({ url, name, gender, size = 40, className }: Props) {
  const label = name ? `${name}` : "Profile picture";
  const box = { width: size, height: size };
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={label}
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        className={cn("shrink-0 rounded-full object-cover", className)}
        style={box}
      />
    );
  }
  return <DefaultAvatar gender={gender} label={label} size={size} className={className} />;
}

const SKIN = "#f1c7a5";
const PALETTE = {
  female: { bg1: "#f5d0fe", bg2: "#e879f9", hair: "#3b1f2b", top: "#a21caf" },
  male: { bg1: "#bfdbfe", bg2: "#60a5fa", hair: "#2a2118", top: "#1d4ed8" },
  other: { bg1: "#fde68a", bg2: "#fbbf24", hair: "#4a3326", top: "#7c3aed" },
} as const;

export function DefaultAvatar({ gender, label, size = 40, className }: { gender?: AvatarGender; label: string; size?: number; className?: string }) {
  const g = gender === "female" || gender === "male" ? gender : "other";
  const c = PALETTE[g];
  const id = `av-${g}`;
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={cn("shrink-0 overflow-hidden rounded-full", className)}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c.bg1} />
          <stop offset="1" stopColor={c.bg2} />
        </linearGradient>
      </defs>
      <rect width="64" height="64" fill={`url(#${id})`} />
      <g className="avatar-art">
        {/* Hair behind the head */}
        {g === "female" && <path d="M14 46c-2-18 4-32 18-32s20 14 18 32c-4 0-6-4-6-4H20s-2 4-6 4z" fill={c.hair} />}
        {/* Shoulders */}
        <path d="M8 66c0-12 10-18 24-18s24 6 24 18z" fill={c.top} />
        {/* Neck and head */}
        <rect x="27" y="40" width="10" height="9" rx="4" fill={SKIN} />
        <ellipse cx="32" cy="29" rx="11" ry="12.5" fill={SKIN} />
        {/* Hair on top */}
        {g === "female" ? (
          <path d="M20 29c0-10 5-15 12-15s12 5 12 15c-3-5-7-8-12-8s-9 3-12 8z" fill={c.hair} />
        ) : g === "male" ? (
          <path d="M20.5 27c-1-10 5-15 11.5-15s12.500 5 11.500 15c-1.500-4-3-6-6-7-4 1.500-9 1.500-13 0-2 1-3.500 3.500-4 7z" fill={c.hair} />
        ) : (
          <path d="M20 28c0-9 5-14 12-14s12 5 12 14c-2-4-6-7-12-7s-10 3-12 7z" fill={c.hair} />
        )}
        {/* Eyes (they blink) and smile */}
        <ellipse className="avatar-eye" cx="27.500" cy="30" rx="1.400" ry="1.800" fill="#2b1b17" />
        <ellipse className="avatar-eye" cx="36.500" cy="30" rx="1.400" ry="1.800" fill="#2b1b17" />
        <path d="M28.500 35.500c2 2 5 2 7 0" stroke="#9a4a3a" strokeWidth="1.400" strokeLinecap="round" fill="none" />
        {g === "female" && <circle cx="24.500" cy="34" r="1.800" fill="#f9a8b8" opacity=".6" />}
        {g === "female" && <circle cx="39.500" cy="34" r="1.800" fill="#f9a8b8" opacity=".6" />}
      </g>
    </svg>
  );
}
