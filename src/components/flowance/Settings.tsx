/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  CircleHelp,
  CirclePlay,
  Download,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  GalleryHorizontal,
  Layers,
  LogIn,
  LogOut,
  Moon,
  Sun,
  SunMoon,
  Trash2,
  Upload,
  UserX,
  Volume2,
  Wallet,
  Waves,
  type LucideIcon,
} from "lucide-react";

import { Avatar } from "@/components/flowance/Avatar";
import { EraseAll } from "@/components/flowance/EraseAll";
import { PageHeader } from "@/components/flowance/PageHeader";
import { previewAccount, SAMPLE_EMAIL, setPreviewAccount } from "@/components/flowance/Welcome";
import { money, payDay } from "@/core/ledger";
import { pickBackup, saveBackup } from "@/data/backup-file";
import { isDemo, showSample } from "@/data/idb";
import { useMonth } from "@/lib/month-store";
import { play, setSound, soundOn } from "@/lib/sound";
import { saveProfile, squarePhoto, useProfile } from "@/lib/profile";

const w = () => window as any;

function Row({
  icon: Icon,
  label,
  sub,
  value,
  onClick,
  danger,
}: {
  icon: LucideIcon;
  label: string;
  sub?: string;
  value?: ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button type="button" className={"set-row" + (danger ? " danger" : "")} onClick={onClick}>
      <Icon className="set-ico" strokeWidth={1.8} aria-hidden="true" />
      <span>
        {label}
        {sub && <small>{sub}</small>}
      </span>
      {value && <em>{value}</em>}
      <ChevronLeft className="set-go" aria-hidden="true" />
    </button>
  );
}

/** A choice between a few, under its own name. */
function Pick({
  icon: Icon,
  label,
  picked,
  options,
  onPick,
}: {
  icon: LucideIcon;
  label: string;
  picked: string;
  options: [key: string, label: string][];
  onPick: (key: string) => void;
}) {
  return (
    <div className="set-pick">
      <span>
        <Icon className="set-ico" strokeWidth={1.8} aria-hidden="true" />
        {label}
      </span>
      <div className={"set-seg" + (options.length > 3 ? " wrap" : "")} role="group" aria-label={label}>
        {options.map(([key, name]) => (
          <button type="button" key={key} aria-pressed={picked === key} onClick={() => onPick(key)}>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Settings() {
  const [open, setOpen] = useState(false);
  const [erasing, setErasing] = useState(false);
  const [account, setAccount] = useState(false);
  const [theme, setTheme] = useState("auto");
  const [look, setLook] = useState("glass");
  const [shades, setShades] = useState({ dark: "mid", light: "white" });
  const [sound, setSoundChoice] = useState("on");
  const [splash, setSplash] = useState("chips");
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
      const { dark = "mid", light = "white" } = document.documentElement.dataset;
      setShades({ dark, light });
      setSoundChoice(soundOn() ? "on" : "off");
      setSplash(document.documentElement.dataset["splash"] ?? "chips");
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

  const pickShade = (mode: "dark" | "light", next: string) => {
    document.documentElement.dataset[mode] = next;
    localStorage.setItem("f" + mode, next);
    setShades((old) => ({ ...old, [mode]: next }));
    w().updateThemeIcon(document.documentElement.dataset["theme"] === "dark"); // the status bar colour
  };

  // reloading replays it, so the choice is seen at once
  const pickSplash = (next: string) => {
    localStorage.setItem("fsplash", next);
    location.replace(location.pathname + (isDemo() ? "?demo" : ""));
  };

  const pickSound = (next: string) => {
    setSound(next === "on");
    setSoundChoice(next);
    void play("tick"); // hear it as soon as it is back on
  };

  const sample = isDemo();

  return (
    <>
      <div className="settings" role="region" aria-label="الإعدادات">
        <PageHeader title="الإعدادات" sub="حسابك وبياناتك وشكل التطبيق" />

        {/* who you are */}
        <div className="set-group">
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
            <div>
              <input
                className="add-name"
                value={profile.name}
                onChange={(e) => saveProfile({ ...profile, name: e.target.value.slice(0, 30) })}
                placeholder="شو اسمك؟"
                aria-label="اسمك"
                enterKeyHint="done"
                onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              />
              {account && (
                <p>
                  <bdi>{SAMPLE_EMAIL}</bdi>
                  <em>متزامن ✓</em>
                </p>
              )}
            </div>
          </div>
          {!account && (
            <Row
              icon={LogIn}
              label="سجّل دخول"
              sub="عشان ما تضيع بياناتك (معاينة)"
              onClick={() => window.dispatchEvent(new Event("flowance:welcome"))}
            />
          )}
        </div>

        <section>
          <h2>التطبيق</h2>
          <div className="set-group">
            <Row
              icon={Wallet}
              label="الراتب"
              value={`${money(state?.budget ?? 0)} JOD · يوم ${payDay(state ?? undefined)}`}
              onClick={() => w().editBudget()}
            />
            <Pick
              icon={SunMoon}
              label="المظهر"
              picked={theme}
              options={[
                ["light", "فاتح"],
                ["dark", "غامق"],
                ["auto", "حسب الجهاز"],
              ]}
              onPick={pickTheme}
            />
            <Pick
              icon={Moon}
              label="درجة الغامق"
              picked={shades.dark}
              options={[
                ["soft", "فاتح"],
                ["mid", "متوسط"],
                ["deep", "غامق"],
              ]}
              onPick={(next) => pickShade("dark", next)}
            />
            <Pick
              icon={Sun}
              label="درجة الفاتح"
              picked={shades.light}
              options={[
                ["white", "فاتح"],
                ["mid", "متوسط"],
                ["dim", "غامق"],
              ]}
              onPick={(next) => pickShade("light", next)}
            />
            <Pick
              icon={Layers}
              label="الشكل"
              picked={look}
              options={[
                ["glass", "زجاجي"],
                ["plain", "عادي"],
              ]}
              onPick={pickLook}
            />
            <Pick
              icon={Waves}
              label="شاشة البداية"
              picked={splash}
              options={[
                ["chips", "المصاريف"],
                ["wave", "الموجة"],
                ["receipt", "الفاتورة"],
                ["count", "العدّاد"],
                ["ask", "السؤال"],
              ]}
              onPick={pickSplash}
            />
            <Pick
              icon={Volume2}
              label="الأصوات"
              picked={sound}
              options={[
                ["on", "شغّالة"],
                ["off", "مطفية"],
              ]}
              onPick={pickSound}
            />
          </div>
        </section>

        <section>
          <h2>بياناتك</h2>
          <div className="set-group">
            <Row icon={Download} label="احفظ نسخة احتياطية" onClick={() => void saveBackup()} />
            {!sample && <Row icon={Upload} label="رجّع نسخة" onClick={pickBackup} />}
            <Row icon={FileSpreadsheet} label="تصدير Excel" onClick={() => w().exportCSV()} />
            <Row icon={FileText} label="تصدير PDF" onClick={() => w().exportPDF()} />
          </div>
          <p className="set-note">
            محفوظة على هالجهاز بس. اللي بتسجّله بالصوت أو الصورة أو الرسالة بيروح لـ Google، ومعه أسماء بنودك، عشان
            ينقرأ.
          </p>
        </section>

        <section>
          <h2>مساعدة</h2>
          <div className="set-group">
            <Row
              icon={CircleHelp}
              label="كيف أستخدمه؟"
              onClick={() => {
                w().setMode("monthly");
                window.dispatchEvent(new Event("flowance:tour"));
              }}
            />
            <Row
              icon={CirclePlay}
              label="فيديو: كيف بتستخدمه"
              onClick={() => window.dispatchEvent(new Event("flowance:video"))}
            />
            <Row
              icon={GalleryHorizontal}
              label="المقدّمة"
              onClick={() => window.dispatchEvent(new Event("flowance:intro"))}
            />
            <Row
              icon={FlaskConical}
              label={sample ? "ابدأ ببياناتي" : "اعرض بيانات سنة تجريبية"}
              onClick={() => showSample(!sample)}
            />
          </div>
        </section>

        {/* what takes something away sits apart, at the end */}
        <section>
          <div className="set-group">
            {account && (
              <>
                <Row
                  icon={LogOut}
                  label="تسجيل خروج"
                  onClick={() =>
                    w().showConfirm("تسجّل خروج؟ بياناتك بتضل على هالموبايل", "خروج", () =>
                      setPreviewAccount(false),
                    )
                  }
                />
                <Row
                  icon={UserX}
                  label="احذف حسابي"
                  danger
                  onClick={() =>
                    w().showConfirm("تحذف حسابك؟ بياناتك على هالموبايل بتضل", "احذف", () =>
                      setPreviewAccount(false),
                    )
                  }
                />
              </>
            )}
            <Row icon={Trash2} label="امسح كل بياناتي" danger onClick={() => setErasing(true)} />
          </div>
        </section>
      </div>
      {erasing && <EraseAll onClose={() => setErasing(false)} />}
    </>
  );
}
