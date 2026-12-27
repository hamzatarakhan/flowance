import { createFileRoute } from "@tanstack/react-router";

import { refuse } from "@/lib/api-guard";

type OAIPart = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } };
type OAIMessage = { role: string; content: string | OAIPart[] };

function toGeminiParts(content: string | OAIPart[]) {
  if (typeof content === 'string') return [{ text: content }];
  return content.map(p => {
    if (p.type === 'text') return { text: p.text };
    const [header = "", data] = p.image_url.url.split(',');
    const mimeType = header.replace('data:', '').replace(';base64', '');
    return { inlineData: { mimeType, data } };
  });
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const refused = refuse(request, 4_500_000);
        if (refused) return refused;
        try {
          const key = process.env["GOOGLE_API_KEY"];
          if (!key) return Response.json({ error: "الذكاء الاصطناعي لسا مش مفعّل: المفتاح مش مضاف على السيرفر" }, { status: 500 });

          const { messages } = (await request.json()) as { messages: OAIMessage[] };
          const contents = messages.map(m => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: toGeminiParts(m.content),
          }));

          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
              body: JSON.stringify({ contents, generationConfig: {
                temperature: 0.1,
                maxOutputTokens: 2048,
                // text only: pulling items out of a sentence needs little thought, and the wait was up to 17s
                ...(messages.every(m => typeof m.content === 'string') && { thinkingConfig: { thinkingLevel: 'low' } }),
              },
            }),
            }
          );

          if (!res.ok) {
            console.error('Gemini', res.status, await res.text().catch(() => ''));
            const msg = res.status === 429
              ? 'كترت الطلبات شوي، استنى دقيقة وجرّب'
              : res.status === 401 || res.status === 403
                ? 'مفتاح الذكاء الاصطناعي مرفوض، لازم يتغيّر'
                : `ما قدرت أقرأها (${res.status})، جرّب كمان مرة`;
            return Response.json({ error: msg }, { status: res.status });
          }

          const data = await res.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
          return Response.json({ text: data.candidates?.[0]?.content?.parts?.[0]?.text || '' });
        } catch (error) {
          return (console.error(error),
          Response.json({ error: 'صار خطأ على السيرفر، جرّب كمان مرة' }, { status: 500 }));
        }
      },
    },
  },
});
