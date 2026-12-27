import { createFileRoute } from "@tanstack/react-router";

import { refuse } from "@/lib/api-guard";

export const Route = createFileRoute("/api/transcribe")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const refused = refuse(request, 4_500_000);
        if (refused) return refused;
        try {
          const key = process.env["GOOGLE_API_KEY"];
          if (!key) return Response.json({ error: "الذكاء الاصطناعي لسا مش مفعّل: المفتاح مش مضاف على السيرفر" }, { status: 500 });

          const incoming = await request.formData();
          const file = incoming.get("file");
          if (!file || typeof file === "string") {
            return Response.json({ error: "ما وصل الصوت، جرّب كمان مرة" }, { status: 400 });
          }
          if (file.size < 1024) {
            return Response.json({ error: "التسجيل فارغ أو قصير جداً، حاول مرة أخرى" }, { status: 400 });
          }

          const mime = (file.type || "audio/webm").split(";")[0];
          const audioBase64 = Buffer.from(await file.arrayBuffer()).toString("base64");

          const prompt = "استمع إلى هذا التسجيل الصوتي وحوّله إلى نص بالعربية فقط. اكتب كل ما تسمعه بدقة دون أي تعليق إضافي.";

          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json", "x-goog-api-key": key },
              body: JSON.stringify({
                contents: [{ role: "user", parts: [{ inlineData: { mimeType: mime, data: audioBase64 } }, { text: prompt }] }],
                generationConfig: { temperature: 0, thinkingConfig: { thinkingLevel: "low" } },
              }),
            }
          );

          if (!res.ok) {
            console.error("Gemini", res.status, await res.text().catch(() => ""));
            const msg = res.status === 429
              ? "كترت الطلبات شوي، استنى دقيقة وجرّب"
              : res.status === 401 || res.status === 403
                ? "مفتاح الذكاء الاصطناعي مرفوض، لازم يتغيّر"
                : `ما قدرت أفهم الصوت (${res.status})، جرّب كمان مرة`;
            return Response.json({ error: msg }, { status: res.status });
          }

          const data = await res.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
          return Response.json({ text: data.candidates?.[0]?.content?.parts?.[0]?.text || "" });
        } catch (error) {
          return (console.error(error),
          Response.json({ error: "صار خطأ على السيرفر، جرّب كمان مرة" }, { status: 500 }));
        }
      },
    },
  },
});
