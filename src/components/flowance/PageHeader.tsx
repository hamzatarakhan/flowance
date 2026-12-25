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
      {!onBack && <Search />}
    </header>
  );
}
