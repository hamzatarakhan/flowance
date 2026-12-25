/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, type ReactNode } from "react";

import { Avatar } from "@/components/flowance/Avatar";
import { EraseAll } from "@/components/flowance/EraseAll";
import { PageHeader } from "@/components/flowance/PageHeader";
import { money } from "@/core/ledger";
import { pickBackup, saveBackup } from "@/data/backup-file";
import { useMonth } from "@/lib/month-store";
import { saveProfile, squarePhoto, useProfile } from "@/lib/profile";

const w = () => window as any;

function Row({
  label,
  value,
  onClick,
  danger,
}: {
  label: string;
  value?: ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button type="button" className={"set-row" + (danger ? " danger" : "")} onClick={onClick}>
      <span>{label}</span>
      {value && <em>{value}</em>}
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polyline points="15 18 9 12 15 6" />
      </svg>
    </button>
  );
}

export function Settings() {
  const [open, setOpen] = useState(false);
  const [erasing, setErasing] = useState(false);
  const [theme, setTheme] = useState("dark");
  const profile = useProfile();
  const state = useMonth();

  useEffect(() => {
    const show = () => {
      setTheme(document.documentElement.dataset["theme"] ?? "dark");
      setOpen(true);
    };
    window.addEventListener("flowance:settings", show);
    return () => window.removeEventListener("flowance:settings", show);
  }, []);

  if (!open) return null;

  const pickTheme = (next: string) => {
    if (next !== theme) w().toggleTheme();
    setTheme(next);
  };

  return (
    <div className="settings" role="dialog" aria-label="الإعدادات">
      <PageHeader title="الإعدادات" onBack={() => setOpen(false)} />

      <div className="set-profile">
        <label aria-label="غيّر صورتك">
          <Avatar profile={profile} />
          <span>غيّر الصورة</span>
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try {
                saveProfile({ ...profile, photo: await squarePhoto(file) });
              } catch {
                w().toast("ما قدرت أقرأ الصورة", "var(--c-danger)");
              }
            }}
          />
        </label>
        <input
          className="add-name"
          value={profile.name}
          onChange={(e) => saveProfile({ ...profile, name: e.target.value.slice(0, 30) })}
          placeholder="شو اسمك؟"
          aria-label="اسمك"
          enterKeyHint="done"
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        />
      </div>

      <h2>المصاري</h2>
      <div className="set-group">
        <Row
          label="الراتب"
          value={`${money(state?.budget ?? 0)} JOD`}
          onClick={() => w().editBudget()}
        />
      </div>

      <h2>المظهر</h2>
      <div className="set-seg" role="group" aria-label="المظهر">
        {[
          ["light", "فاتح"],
          ["dark", "غامق"],
        ].map(([key, label]) => (
          <button
            type="button"
            key={key}
            aria-pressed={theme === key}
            onClick={() => pickTheme(key!)}
          >
            {label}
          </button>
        ))}
      </div>

      <h2>بياناتك</h2>
      <div className="set-group">
        <Row label="احفظ نسخة احتياطية" onClick={() => void saveBackup()} />
        <Row label="رجّع نسخة" onClick={pickBackup} />
        <Row label="تصدير Excel" onClick={() => w().exportCSV()} />
        <Row label="تصدير PDF" onClick={() => w().exportPDF()} />
      </div>
      <p className="set-note">
        بياناتك محفوظة على هالجهاز بس. الصوت والصورة والرسالة اللي بتسجّل منها بتروح لخدمة Google عشان
        تنقرأ. الحساب والمزامنة لسا عم نبنيهم.
      </p>

      <h2>مساعدة</h2>
      <div className="set-group">
        <Row
          label="كيف أستخدمه؟"
          onClick={() => {
            setOpen(false);
            w().setMode("monthly");
            window.dispatchEvent(new Event("flowance:tour"));
          }}
        />
      </div>

      <div className="set-group">
        <Row label="امسح كل بياناتي" danger onClick={() => setErasing(true)} />
      </div>

      {erasing && <EraseAll onClose={() => setErasing(false)} />}
    </div>
  );
}
