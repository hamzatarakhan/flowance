import { useEffect, useState } from "react";

import { Avatar } from "@/components/flowance/Avatar";
import { openSettings, PageHeader } from "@/components/flowance/PageHeader";
import { useProfile } from "@/lib/profile";

/** The home greets by name; «مصاريفي» shows its title. */
export function Header() {
  const [daily, setDaily] = useState(false);
  const profile = useProfile();

  useEffect(() => {
    const mode = (e: Event) => setDaily((e as CustomEvent).detail === "daily");
    window.addEventListener("flowance:mode", mode);
    return () => window.removeEventListener("flowance:mode", mode);
  }, []);

  if (daily) return <PageHeader title="مصاريفي" />;

  const name = profile.name.trim().split(/\s+/)[0];
  return (
    <PageHeader
      eyebrow={new Date().getHours() < 12 ? "صباح الخير" : "مسا الخير"}
      title={name ? `أهلاً، ${name}` : "أهلاً فيك"}
      lead={
        <button type="button" className="avatar-btn" onClick={openSettings} aria-label="حسابك">
          <Avatar profile={profile} />
        </button>
      }
    />
  );
}
