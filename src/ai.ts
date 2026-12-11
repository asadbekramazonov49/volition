import { A } from './brand';
import { pickTemplate } from './templates';
import type { ChatMsg, Mode } from './store';

export type AIResult = { reply: string; title?: string; html?: string };

const URL_ = import.meta.env.VITE_ASSISTANT_URL as string | undefined;
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const aiMode: 'live' | 'demo' = URL_ ? 'live' : 'demo';

// One entry point for both modes. Live mode calls the server (supabase/functions/assistant),
// which holds the Anthropic API key. The key never reaches the browser.
export async function ask(mode: Mode, history: ChatMsg[], currentHtml?: string): Promise<AIResult> {
  if (!URL_) return demo(mode, history, currentHtml);
  const res = await fetch(URL_, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(ANON ? { authorization: `Bearer ${ANON}`, apikey: ANON } : {}),
    },
    body: JSON.stringify({
      mode,
      currentHtml: currentHtml || null,
      messages: history.map((m) => ({ role: m.role, content: m.text })),
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `The assistant is unavailable (${res.status}).`);
  return data as AIResult;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function demo(mode: Mode, history: ChatMsg[], currentHtml?: string): Promise<AIResult> {
  await wait(700);
  const last = history[history.length - 1]?.text || '';
  if (mode === 'personal') return { reply: personalReply(last) };

  if (currentHtml && history.filter((m) => m.role === 'user').length > 1) {
    return {
      reply: `Demo mode can't edit code from your words, so I kept the current build. With live AI turned on, ${A} rewrites the app to match: "${last.slice(0, 80)}".`,
    };
  }
  const t = pickTemplate(last);
  return {
    title: t.title,
    html: t.html,
    reply: `I built a first working version of your ${t.kind}, "${t.title}". The main flow already works: try it in the preview. Tell me what to change next, for example the name, colours or a new page.`,
  };
}

function personalReply(q: string): string {
  const p = q.toLowerCase();
  if (/(flight|fly|ticket|airport)/.test(p))
    return `Here's how I'd plan it:\n1. Tell me your dates, departure city and budget.\n2. I compare direct and one-stop options and pick the best 3.\n3. You choose, and I prepare the booking for your approval.\n\nDemo mode can't search live fares. With live AI and a travel connection, I'd do this for you.`;
  if (/(hotel|stay|room)/.test(p))
    return `For hotels I need the city, dates, number of guests and a price range. I'll shortlist places with good reviews near where you need to be, and nothing is booked until you approve it.`;
  if (/(restaurant|dinner|lunch|table)/.test(p))
    return `Tell me the area, time, party size and the kind of food you like. I'll suggest three places and prepare a reservation request. It's only confirmed once the restaurant confirms.`;
  if (/(buy|shop|gift|order)/.test(p))
    return `Tell me what it's for, your budget and any must-haves. I'll compare a few options and prepare a cart. You approve before anything is paid.`;
  if (/(research|compare|explain|what is|how does)/.test(p))
    return `Good question. In demo mode I can only give a short answer, but with live AI turned on I research it properly and summarise the key points with the trade-offs.`;
  return `Got it. I can help with research, travel, restaurants, shopping and tasks in your connected apps. What would you like me to do first?`;
}
