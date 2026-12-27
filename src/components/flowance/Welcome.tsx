/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";

import { CirclePlay } from "lucide-react";

import { useMonth } from "@/lib/month-store";
import { saveProfile, useProfile } from "@/lib/profile";
import { soundOn } from "@/lib/sound";

const w = () => window as any;
const ACCOUNT = "flowance_preview_account";

/**
 * The sign-in journey, screens only: nothing is sent anywhere. The name and salary typed in it are
 * kept on the phone like any others, and a flag stands in for the session.
 * ponytail: swap the flag and the timeout for Supabase's Google sign-in when the keys exist.
 */
/** Plays with its sounds, unless they are switched off. A phone that refuses sound here plays it muted. */
const playAloud = (v: HTMLVideoElement | null) => {
  if (!v) return;
  v.muted = !soundOn();
  v.play().catch(() => {
    v.muted = true;
    v.play().catch(() => {});
  });
};

export const previewAccount = () => localStorage.getItem(ACCOUNT) === "1";
export function setPreviewAccount(on: boolean) {
  if (on) localStorage.setItem(ACCOUNT, "1");
  else localStorage.removeItem(ACCOUNT);
  window.dispatchEvent(new Event("flowance:account"));
}
export const SAMPLE_EMAIL = "ahmad@example.com";

// a ribbon of thin lines: wide on one side, gathering as it flows to the other
const LINES = Array.from({ length: 28 }, (_, i) => {
  const t = i / 27;
  return `M-10 ${8 + 190 * t}C110 ${2 + 215 * t} 205 ${268 - 62 * t} 400 ${172 + 86 * t}`;
});

type Step = "welcome" | "account" | "signing" | "name" | "salary" | "merge" | "done";

export function Welcome() {
  const [step, setStep] = useState<Step | null>(null);
  const [name, setName] = useState("");
  const [provider, setProvider] = useState("Google");
  const [salary, setSalary] = useState("");
  const [video, setVideo] = useState(false);
  const [hadData, setHadData] = useState(false);
  const atLaunch = useRef(false);
  const profile = useProfile();
  const state = useMonth();

  useEffect(() => {
    if (/[?&]login\b/.test(location.search)) {
      atLaunch.current = true;
      setStep("welcome");
    }
    const show = () => {
      atLaunch.current = false;
      setStep("welcome");
    };
    const play = () => setVideo(true);
    window.addEventListener("flowance:welcome", show);
    window.addEventListener("flowance:video", play);
    return () => {
      window.removeEventListener("flowance:welcome", show);
      window.removeEventListener("flowance:video", play);
    };
  }, []);

  useEffect(() => {
    if (step !== "signing") return;
    const timer = setTimeout(() => {
      const budget = w().captureSummary().left === null ? 0 : (state?.budget ?? 0);
      setHadData(budget > 0);
      setName((old) => old || profile.name);
      setSalary((old) => old || (budget > 0 ? String(budget) : ""));
      setStep("name");
    }, 1200);
    return () => clearTimeout(timer);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => {
    setStep(null);
    // the "what did you spend" screen is waiting underneath: let it see the salary
    if (atLaunch.current) window.dispatchEvent(new Event("flowance:capture"));
  };
  const finish = () => {
    setPreviewAccount(true);
    setStep("done");
  };

  const sheet = video && (
    <div className="video-shade" onClick={() => setVideo(false)}>
      <div className="video-sheet" role="dialog" aria-label="كيف بيشتغل التطبيق">
        <video
          className="video-slot"
          src={`${import.meta.env.BASE_URL}how.mp4`}
          poster={`${import.meta.env.BASE_URL}how.jpg`}
          controls
          ref={playAloud}
          playsInline
          onClick={(e) => e.stopPropagation()} // the shade behind closes on a tap
        />
        <button type="button" className="wl-ghost">
          سكّر
        </button>
      </div>
    </div>
  );

  if (!step) return sheet || null;

  const signIn = (with_: string) => {
    setProvider(with_);
    setStep("account");
  };

  return (
    <div className="welcome night signin" role="dialog" aria-label="تسجيل الدخول">
      <svg className="si-lines" viewBox="0 0 390 300" preserveAspectRatio="none" aria-hidden="true">
        {LINES.map((d, i) => (
          <path key={i} d={d} pathLength="1" style={{ animationDelay: `${i * 0.025}s` }} />
        ))}
      </svg>
      {/* a new step is a new box, so it slides in */}
      <div className="wl-step" key={step}>
        {step === "welcome" && (
          <>
            <div className="si-top">
              <span className="si-logo" dir="ltr">
                <svg viewBox="0 0 64 64" aria-hidden="true">
                  <path d="M8 46 24 30l9 9 23-23M41 16h15v15" />
                </svg>
                Flowance
              </span>
              <button type="button" className="si-skip" onClick={close}>
                جرّب بدون حساب
              </button>
            </div>

            <div className="si-copy">
              <h1>
                راتبك ومصاريفك
                <br />
                كلها قدامك.
                <em>بكبسة وحدة.</em>
              </h1>
              <p>سجّل مصروفك بصوتك أو بصورة الفاتورة، وشوف قديش باقي معك لآخر الشهر.</p>
              <button type="button" className="si-link" onClick={() => setVideo(true)}>
                <CirclePlay aria-hidden="true" />
                شوف كيف بيشتغل
              </button>
            </div>

            <div className="wl-actions">
              <button type="button" className="wl-google" onClick={() => signIn("Google")}>
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.5 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.5 5.8c4.4-4.1 6.8-10.1 6.8-17.2z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C1 16.4 0 20.1 0 24s1 7.6 2.6 10.8l7.9-6.2z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.2C6.5 42.6 14.6 48 24 48z"
                  />
                </svg>
                كمّل بحساب Google
              </button>
              <button type="button" className="si-apple" onClick={() => signIn("Apple")}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M16.4 1.4c0 1.1-.5 2.3-1.2 3.1-.7.9-2 1.6-3 1.6h-.3l-.1-.4c0-1.1.6-2.3 1.2-3 .8-.9 2.1-1.6 3.3-1.7l.1.4zm4.5 15.7c0 .1-.5 1.6-1.5 3.1-.9 1.4-1.9 2.7-3.4 2.7s-1.9-.9-3.6-.9-2.3.9-3.7.9-2.3-1.3-3.4-2.8c-1.3-1.8-2.3-4.6-2.3-7.3 0-4.3 2.8-6.5 5.5-6.5 1.5 0 2.7.9 3.6.9s2.2-1 3.9-1c.6 0 2.9.1 4.4 2.2-.1.1-2.4 1.4-2.4 4.2 0 3.3 2.8 4.4 2.9 4.5z" />
                </svg>
                كمّل بحساب Apple
              </button>
              <p>
                عندك حساب؟{" "}
                <button type="button" onClick={() => signIn("Google")}>
                  سجّل دخول
                </button>
              </p>
              <small>معاينة للشكل: الدخول لسا مش شغّال.</small>
            </div>
          </>
        )}

        {step === "account" && (
          <div className="wl-form">
            <h1>اختار حسابك</h1>
            <p>هون {provider} بتفتح صفحتها، وبتختار منها حسابك.</p>
            <button type="button" className="wl-account" onClick={() => setStep("signing")}>
              <i>أ</i>
              <span>
                <b>{profile.name || "أحمد"}</b>
                <small dir="ltr">{SAMPLE_EMAIL}</small>
              </span>
            </button>
            <button type="button" className="wl-ghost" onClick={() => setStep("welcome")}>
              رجوع
            </button>
            <p className="wl-note">حساب وهمي للمعاينة، وما بنطلب كلمة سر.</p>
          </div>
        )}

        {step === "signing" && (
          <div className="wl-center">
            <span className="wl-spin" />
            <p>عم ندخّلك…</p>
          </div>
        )}

        {(step === "name" || step === "salary") && (
          <form
            className="wl-form"
            onSubmit={(e) => {
              e.preventDefault();
              (document.activeElement as HTMLElement | null)?.blur();
              if (step === "name") {
                saveProfile({ ...profile, name: name.trim() });
                setStep("salary");
              } else if (w().setBudget(salary)) {
                if (hadData) setStep("merge");
                else finish();
              }
            }}
          >
            <div className="wl-dots" aria-hidden="true">
              <i className="on" />
              <i className={step === "salary" ? "on" : ""} />
            </div>
            <h1>{step === "name" ? "شو نناديك؟" : "قديش راتبك بالشهر؟"}</h1>
            <p>
              {step === "name"
                ? "عشان نرحّب فيك باسمك."
                : "منه بنحسب قديش باقي معك. بتغيّره وقت ما بدك."}
            </p>
            {step === "name" ? (
              <input
                key="name"
                className="add-name"
                value={name}
                onChange={(e) => setName(e.target.value.slice(0, 30))}
                placeholder="اسمك"
                aria-label="اسمك"
                enterKeyHint="next"
              />
            ) : (
              <input
                key="salary"
                className="add-name"
                value={salary}
                onChange={(e) => setSalary(e.target.value.replace(/[^\d.]/g, ""))}
                placeholder="0.000 JOD"
                aria-label="الراتب"
                inputMode="decimal"
                enterKeyHint="done"
              />
            )}
            <button
              type="submit"
              className="wl-primary"
              disabled={step === "name" ? !name.trim() : !(+salary > 0)}
            >
              متابعة
            </button>
          </form>
        )}

        {step === "merge" && (
          <div className="wl-form">
            <h1>في بيانات على هالموبايل</h1>
            <p>راتبك وأقسامك ومصاريفك. نحفظها بحسابك عشان ما تضيع؟</p>
            <button type="button" className="wl-primary" onClick={finish}>
              احفظها بحسابي
            </button>
            <button type="button" className="wl-ghost" onClick={finish}>
              مش هسه
            </button>
          </div>
        )}

        {step === "done" && (
          <div className="wl-form">
            <h1>جاهز يا {name.trim()}</h1>
            <p>هسه كل ما تصرف إشي، سجّله بوحدة من هدول:</p>
            <ul className="wl-ways">
              <li>احكيه بصوتك</li>
              <li>صوّر الفاتورة</li>
              <li>الصق رسالة البنك</li>
            </ul>
            <button type="button" className="wl-primary" onClick={close}>
              يلا نبلّش
            </button>
            <p className="wl-note">معاينة: لسا ما انحفظ إشي على سيرفر.</p>
          </div>
        )}
      </div>
      {sheet}
    </div>
  );
}
