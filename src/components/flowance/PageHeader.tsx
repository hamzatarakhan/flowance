import { Avatar } from "@/components/flowance/Avatar";
import { h } from "@/lib/flowance-runtime";
import { useProfile } from "@/lib/profile";

export const openSettings = () => window.dispatchEvent(new Event("flowance:settings"));

function Search() {
  return (
    <button type="button" className="icon-btn" onClick={h(`openSearch()`)} aria-label="بحث">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
    </button>
  );
}

/**
 * One header for every screen. A tab has your photo (it opens the settings), its title, and search;
 * a page opened from somewhere has a back button before its title.
 */
export function PageHeader({
  title,
  eyebrow,
  onBack,
}: {
  title: string;
  eyebrow?: string;
  onBack?: () => void;
}) {
  const profile = useProfile();
  return (
    <header className="page-head">
      {onBack ? (
        <button type="button" className="icon-btn head-back" onClick={onBack} aria-label="رجوع">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      ) : (
        <button type="button" className="avatar-btn" onClick={openSettings} aria-label="الإعدادات">
          <Avatar profile={profile} />
        </button>
      )}
      <div className="page-head-text">
        {eyebrow && <span suppressHydrationWarning>{eyebrow}</span>}
        <h1>{title}</h1>
      </div>
      {!onBack && (
        <>
          <Search />
          <button
            type="button"
            className="icon-btn head-settings"
            onClick={openSettings}
            aria-label="الإعدادات"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
            </svg>
          </button>
        </>
      )}
    </header>
  );
}
