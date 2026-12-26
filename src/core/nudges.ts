// The friendly line under the salary card: one message, the most pressing thing the numbers say.
// Pure, like ledger.ts, so a React Native app can use it as it is.
import { homeSummary, monthKey, sectionSummary, spentIn, type Month, type Spend } from "./ledger.ts";

export type Nudge = { tone: "warn" | "good" | "calm"; text: string };

const dinars = (n: number) =>
  `${+n.toFixed(2)} ${Number.isInteger(n) && n >= 3 && n <= 10 ? "دنانير" : "دينار"}`;

export const daysText = (n: number) =>
  n === 1 ? "يوم واحد" : n === 2 ? "يومين" : `${n} ${n <= 10 ? "أيام" : "يوم"}`;

/** Null until there is a salary. The wording changes from day to day, never while you look at it. */
export function nudge(month: Month, spends: Spend[], now: Date): Nudge | null {
  const { budget, left, today, pace, owed } = homeSummary(month, spends, now);
  if (left === null) return null;
  const day = now.getDate();
  const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - day + 1;
  const spent = spentIn(spends, monthKey(now));
  const say = (tone: Nudge["tone"], ...lines: string[]) => ({ tone, text: lines[day % lines.length]! });

  if (left < 0)
    return say(
      "warn",
      "الراتب خلص والشهر لسا قاعد. من هسه لآخره: «شكراً، مش جوعان».",
      `صرفت أكتر من راتبك بـ ${dinars(-left)}. محفظتك طالبة إجازة.`,
    );
  if (today > (2 * (left + today)) / daysLeft && daysLeft > 1)
    return say(
      "warn",
      `اليوم إيدك كانت فرطة: ${dinars(today)}. بكرا اعمل حالك ما معك فكة.`,
      `يا كريم! ${dinars(today)} بيوم واحد. بكرا القهوة من البيت.`,
    );
  const over = sectionSummary(month, spends, monthKey(now)).find(
    (s) => s.amount > 0 && s.used > s.amount,
  );
  if (over)
    return say(
      "warn",
      `قسم ${over.name} زاد عن حده ${dinars(over.used - over.amount)}. هدّي اللعب فيه شوي.`,
      `${over.name} طلعت عن الخط بـ ${dinars(over.used - over.amount)}. خليها ترتاح لأول الشهر.`,
    );
  if (day <= 10 && spent >= (left + spent) / 2 && spent > 0)
    return say(
      "warn",
      "لساتك بأول الشهر ونص المصروف طار. على مهلك شوي.",
      "لسا ما وصلنا نص الشهر! امسك إيدك شوي.",
    );
  if (left < budget * 0.15 && daysLeft > 5)
    return say(
      "warn",
      `ضايل معك ${dinars(left)} لـ ${daysText(daysLeft)}. أيام المقلوبة البيتية وصلت.`,
      `${dinars(left)} لـ ${daysText(daysLeft)}: الوضع بدو حكمة. أجّل الطلبيات.`,
    );
  if (pace === "fast")
    return say(
      "warn",
      "مصروفك سابق أيام الشهر. دوس بريك شوي.",
      "ماشي أسرع من الشهر، والراتب الجاي مش ماشي بسرعتك.",
    );
  if (owed > 0 && daysLeft <= 10)
    return say("calm", `لساك عليك ${dinars(owed)}. خبّيها على جنب قبل ما تتبخّر.`);
  if (daysLeft <= 5 && left >= budget * 0.1)
    return say(
      "good",
      `ضايل ${daysText(daysLeft)} ومعك ${dinars(left)}. أسطورة! حط منها للادخار، ولا تنسى الصدقة.`,
    );
  if (day <= 3)
    return say(
      "good",
      "نزل الراتب! افرح، بس شوي شوي. وتنساش تتصدق بجزء منه.",
      "أول الشهر: ادفع التزاماتك، وخبّي إشي للادخار، وتصدّق ولو بالقليل.",
    );
  if (today === 0) return say("good", "لسا ما صرفت إشي اليوم. يا سلام، خليك هيك.");
  return say(
    "good",
    "وضعك تمام. كمّل هيك وبتوصل آخر الشهر ملك.",
    "ماشي صح. وإذا فاض معك إشي اليوم، تصدّق بشوي.",
    "مصروفك موزون. حتى إمك رح تنبسط منك.",
  );
}
