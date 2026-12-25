import type { Profile } from "@/lib/profile";

export function Avatar({ profile }: { profile: Profile }) {
  if (profile.photo) return <img className="avatar" src={profile.photo} alt="" />;
  return (
    <span className="avatar" aria-hidden="true">
      {profile.name.trim().charAt(0) || (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      )}
    </span>
  );
}
