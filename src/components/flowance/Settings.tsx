/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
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
  type LucideIcon,
} from "lucide-react";

import { Avatar } from "@/components/flowance/Avatar";
import { EraseAll } from "@/components/flowance/EraseAll";
import { PageHeader } from "@/components/flowance/PageHeader";
import { previewAccount, SAMPLE_EMAIL, signOut } from "@/components/flowance/Welcome";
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

/** How dark or how light, lightest first, each shown in its own page and card colour. */
const SHADES: Record<"dark" | "light", [key: string, label: string, bg: string, card: string][]> = {
  dark: [
    ["soft", "أفتح", "#222b3d", "#2e384d"],
    ["mid", "وسط", "#161d2b", "#212a3b"],
    ["deep", "أغمق", "#0b101a", "#151d2b"],
  ],
  light: [
    ["white", "أفتح", "#ffffff", "#f1f4fa"],
    ["mid", "وسط", "#e9edf5", "#f7f9fc"],
    ["dim", "أغمق", "#d9dfea", "#e9edf5"],
  ],
};

/** A choice between a few, under its own name when the section's title doesn't already say it. */
function Pick({
  icon: Icon,
  label,
  picked,
  options,
  onPick,
}: {
  icon?: LucideIcon;
  label: string;
  picked: string;
  options: [key: string, label: ReactNode][];
  onPick: (key: string) => void;
}) {
  return (
    <div className="set-pick">
      {Icon && (
        <span>
          <Icon className="set-ico" strokeWidth={1.8} aria-hidden="true" />
          {label}
        </span>
      )}
      <div className="set-seg" role="group" aria-label={label}>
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

  const pickSound = (next: string) => {
    setSound(next === "on");
    setSoundChoice(next);
    void play("tick"); // hear it as soon as it is back on
  };

  const sample = isDemo();
  // the shade offered is the one on screen: the picked look, or the phone's when following it
  const mode: "dark" | "light" =
    document.documentElement.dataset["theme"] === "light" ? "light" : "dark";
  const soundsOn = sound === "on";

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
            <button
              type="button"
              role="switch"
              aria-checked={soundsOn}
              className="set-row"
              onClick={() => pickSound(soundsOn ? "off" : "on")}
            >
              <Volume2 className="set-ico" strokeWidth={1.8} aria-hidden="true" />
              <span>الأصوات</span>
              <i className="set-switch" aria-hidden="true" />
            </button>
          </div>
        </section>

        <section>
          <h2>المظهر</h2>
          <div className="set-group">
            <Pick
              label="المظهر"
              picked={theme}
              options={(
                [
                  ["light", "فاتح", Sun],
                  ["dark", "غامق", Moon],
                  ["auto", "حسب الجهاز", SunMoon],
                ] as const
              ).map(([key, name, Icon]) => [
                key,
                <>
                  <Icon aria-hidden="true" />
                  {name}
                </>,
              ])}
              onPick={pickTheme}
            />
            {/* a new mode is a new box, so it fades in */}
            <div className="set-pick set-shade" key={mode}>
              <span>{mode === "dark" ? "درجة الغامق" : "درجة الفاتح"}</span>
              <div className="set-swatches" role="group" aria-label="الدرجة">
                {SHADES[mode].map(([key, name, bg, card]) => (
                  <button
                    type="button"
                    key={key}
                    aria-pressed={shades[mode] === key}
                    onClick={() => pickShade(mode, key)}
                  >
                    <i style={{ "--sw": bg, "--sw-card": card } as CSSProperties} aria-hidden="true">
                      <b />
                      <b />
                    </i>
                    {name}
                  </button>
                ))}
              </div>
            </div>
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
                    w().showConfirm("تسجّل خروج؟ بياناتك بتضل على هالموبايل", "خروج", signOut)
                  }
                />
                <Row
                  icon={UserX}
                  label="احذف حسابي"
                  danger
                  onClick={() =>
                    w().showConfirm("تحذف حسابك؟ بياناتك على هالموبايل بتضل", "احذف", signOut)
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
