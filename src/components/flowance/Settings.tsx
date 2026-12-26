/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, type ReactNode } from "react";

import { Avatar } from "@/components/flowance/Avatar";
import { EraseAll } from "@/components/flowance/EraseAll";
import { PageHeader } from "@/components/flowance/PageHeader";
import { previewAccount, SAMPLE_EMAIL, setPreviewAccount } from "@/components/flowance/Welcome";
import { money } from "@/core/ledger";
import { pickBackup, saveBackup } from "@/data/backup-file";
import { isDemo, showSample } from "@/data/idb";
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
  const [account, setAccount] = useState(false);
  const [theme, setTheme] = useState("auto");
  const [look, setLook] = useState("glass");
  const profile = useProfile();
  const state = useMonth();

  useEffect(() => {
    const tab = (on: boolean) =>
      document.getElementById("modeTabSettings")?.classList.toggle("on", on);
    const close = () => {
      setOpen(false);
      tab(false);
    };
    const show = () => {
      window.dispatchEvent(new Event("flowance:report-close"));
      setTheme(localStorage.getItem("ftheme_ar") ?? "auto");
      setLook(document.documentElement.dataset["look"] ?? "glass");
      setOpen(true);
      tab(true);
      document
        .querySelectorAll("#modeTabMonthly, #modeTabDaily")
        .forEach((t) => t.classList.remove("on"));
    };
    const signed = () => setAccount(previewAccount());
    signed();
    window.addEventListener("flowance:account", signed);
    window.addEventListener("flowance:settings", show);
    window.addEventListener("flowance:report", close);
    window.addEventListener("flowance:report-close", close);
    return () => {
      window.removeEventListener("flowance:account", signed);
      window.removeEventListener("flowance:settings", show);
      window.removeEventListener("flowance:report", close);
      window.removeEventListener("flowance:report-close", close);
    };
  }, []);

  if (!open) return null;

  const pickTheme = (next: string) => {
    w().setTheme(next);
    setTheme(next);
  };

  const pickLook = (next: string) => {
    document.documentElement.dataset["look"] = next;
    localStorage.setItem("flook", next);
    setLook(next);
  };

  const sample = isDemo();

  return (
    <>
      <div className="settings" role="region" aria-label="الإعدادات">
        <PageHeader title="الإعدادات" sub="حسابك وبياناتك وشكل التطبيق" />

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

        <h2>حسابك (معاينة)</h2>
        <div className="set-group">
          {account ? (
            <>
              <div className="set-row set-account">
                <span>
                  {profile.name || "أحمد"}
                  <small dir="ltr">{SAMPLE_EMAIL}</small>
                </span>
                <em>متزامن ✓</em>
              </div>
              <Row
                label="تسجيل خروج"
                onClick={() =>
                  w().showConfirm("تسجّل خروج؟ بياناتك بتضل على هالموبايل", "خروج", () =>
                    setPreviewAccount(false),
                  )
                }
              />
              <Row
                label="احذف حسابي"
                danger
                onClick={() =>
                  w().showConfirm("تحذف حسابك؟ بياناتك على هالموبايل بتضل", "احذف", () =>
                    setPreviewAccount(false),
                  )
                }
              />
            </>
          ) : (
            <Row
              label="سجّل دخول"
              value="عشان ما تضيع بياناتك"
              onClick={() => window.dispatchEvent(new Event("flowance:welcome"))}
            />
          )}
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
            ["auto", "حسب الجهاز"],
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

        <div className="set-seg" role="group" aria-label="الشكل">
          {[
            ["glass", "زجاجي"],
            ["plain", "عادي"],
          ].map(([key, label]) => (
            <button
              type="button"
              key={key}
              aria-pressed={look === key}
              onClick={() => pickLook(key!)}
            >
              {label}
            </button>
          ))}
        </div>

        <h2>للتجربة</h2>
        <div className="set-group">
          <Row
            label={sample ? "ابدأ ببياناتي" : "اعرض بيانات سنة تجريبية"}
            onClick={() => showSample(!sample)}
          />
        </div>

        <h2>بياناتك</h2>
        <div className="set-group">
          <Row label="احفظ نسخة احتياطية" onClick={() => void saveBackup()} />
          {!sample && <Row label="رجّع نسخة" onClick={pickBackup} />}
          <Row label="تصدير Excel" onClick={() => w().exportCSV()} />
          <Row label="تصدير PDF" onClick={() => w().exportPDF()} />
        </div>
        <p className="set-note">
          بياناتك محفوظة على هالجهاز بس. الصوت والصورة والرسالة اللي بتسجّل منها بتروح لخدمة Google
          عشان تنقرأ. الحساب والمزامنة لسا عم نبنيهم.
        </p>

        <h2>مساعدة</h2>
        <div className="set-group">
          <Row label="المقدّمة" onClick={() => window.dispatchEvent(new Event("flowance:intro"))} />
          <Row
            label="فيديو: كيف بتستخدمه"
            onClick={() => window.dispatchEvent(new Event("flowance:video"))}
          />
          <Row
            label="كيف أستخدمه؟"
            onClick={() => {
              w().setMode("monthly");
              window.dispatchEvent(new Event("flowance:tour"));
            }}
          />
        </div>

        <div className="set-group">
          <Row label="امسح كل بياناتي" danger onClick={() => setErasing(true)} />
        </div>
      </div>
      {erasing && <EraseAll onClose={() => setErasing(false)} />}
    </>
  );
}
