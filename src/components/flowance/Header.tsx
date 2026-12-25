import { useEffect, useState } from "react";

import { PageHeader } from "@/components/flowance/PageHeader";
import { isDemo, showSample } from "@/data/idb";
import { useProfile } from "@/lib/profile";

/** The home greets by name; «مصاريفي» shows its title. */
export function Header() {
  const [daily, setDaily] = useState(false);
  const [sample, setSample] = useState(false);
  const profile = useProfile();

  useEffect(() => {
    const mode = (e: Event) => setDaily((e as CustomEvent).detail === "daily");
    const data = () => setSample(isDemo());
    window.addEventListener("flowance:mode", mode);
    window.addEventListener("flowance:data", data);
    return () => {
      window.removeEventListener("flowance:mode", mode);
      window.removeEventListener("flowance:data", data);
    };
  }, []);

  if (daily) return <PageHeader title="مصاريفي" sub="كل اللي صرفته، يوم بيوم" />;

  const name = profile.name.trim().split(/\s+/)[0];
  return (
    <>
      <PageHeader
        avatar
        eyebrow={new Date().getHours() < 12 ? "صباح الخير" : "مسا الخير"}
        title={name ? `أهلاً، ${name}` : "أهلاً فيك"}
      />
      {sample && (
        <div className="sample-note">
          <span>هاي بيانات تجريبية</span>
          <button type="button" onClick={() => showSample(false)}>
            ابدأ ببياناتي
          </button>
        </div>
      )}
    </>
  );
}
