// The AI endpoints spend the app's Gemini quota, so they answer this app only, at a human pace.
// ponytail: counted per server instance and the Origin can be faked outside a browser; a Vercel
// Firewall rate limit (or sign-in) is the real wall once the app has strangers on it.
const hits = new Map<string, { from: number; count: number }>();
const WINDOW = 60_000;
const PER_WINDOW = 30;

export function refuse(request: Request, maxBytes: number): Response | null {
  const no = (status: number, error: string) => Response.json({ error }, { status });
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host)
    return no(403, "طلب مش من التطبيق");
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes)
    return no(413, "الملف كبير، جرّب أصغر");

  const who = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "?";
  const now = Date.now();
  const seen = hits.get(who);
  if (!seen || now - seen.from > WINDOW) {
    if (hits.size > 5000) hits.clear();
    hits.set(who, { from: now, count: 1 });
    return null;
  }
  return ++seen.count > PER_WINDOW ? no(429, "كترت الطلبات شوي، استنى دقيقة وجرّب") : null;
}
