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
  LogIn,
  LogOut,
  SlidersHorizontal,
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

export function Settings() {
  const [open, setOpen] = useState(false);
  const [erasing, setErasing] = useState(false);
  const [account, setAccount] = useState(false);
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

  const pickSound = (next: string) => {
    setSound(next === "on");
    setSoundChoice(next);
    void play("tick"); // hear it as soon as it is back on
  };

  const sample = isDemo();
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
              value={`${money(state?.budget ?? 0)} JOD · ${state?.payDates ? "يوم متغيّر" : `يوم ${payDay(state ?? undefined)}`}`}
              onClick={() => w().editBudget()}
            />
            <Row
              icon={SlidersHorizontal}
              label="خصّص التطبيق"
              sub="ترتيب الصفحات والألوان والمظهر"
              onClick={() => window.dispatchEvent(new Event("flowance:customize"))}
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
          <h2>بياناتك</h2>
          <div className="set-group">
            <Row icon={Download} label="احفظ نسخة احتياطية" onClick={() => void saveBackup()} />
            {!sample && <Row icon={Upload} label="رجّع نسخة" onClick={pickBackup} />}
            <Row icon={FileSpreadsheet} label="تصدير Excel" onClick={() => w().exportCSV()} />
            <Row icon={FileText} label="تصدير PDF" onClick={() => w().exportPDF()} />
          </div>
          <p className="set-note">
            محفوظة على هالجهاز بس. اللي بتسجّله بالصوت أو الصورة أو الكتابة بيروح لـ Google، ومعه
            أسماء بنودك، عشان ينقرأ.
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
                    w().showConfirm("تسجّل خروج؟ بياناتك بتضل على هالموبايل", "خروج", signOut, {
                      goes: ["دخولك للحساب"],
                      stays: ["مصاريفك", "أقسامك", "راتبك"],
                    })
                  }
                />
                <Row
                  icon={UserX}
                  label="احذف حسابي"
                  danger
                  onClick={() =>
                    w().showConfirm("تحذف حسابك؟ بياناتك على هالموبايل بتضل", "احذف", signOut, {
                      goes: ["حسابك"],
                      stays: ["مصاريفك", "أقسامك", "راتبك"],
                    })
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
