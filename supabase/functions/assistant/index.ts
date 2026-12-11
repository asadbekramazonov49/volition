// Supabase Edge Function: the only place that holds the Anthropic API key.
// Deploy:  supabase functions deploy assistant --no-verify-jwt
// Secrets: supabase secrets set ANTHROPIC_API_KEY=sk-ant-...  ALLOWED_ORIGIN=https://you.github.io
import Anthropic from 'npm:@anthropic-ai/sdk';

const ASSISTANT = Deno.env.get('ASSISTANT_NAME') ?? 'Mira';
const PRODUCT = Deno.env.get('PRODUCT_NAME') ?? 'Volition';
const ALLOWED_ORIGIN = Deno.env.get('ALLOWED_ORIGIN') ?? '*';
const MODEL = Deno.env.get('ASSISTANT_MODEL') ?? 'claude-opus-5-5';

const client = new Anthropic(); // reads ANTHROPIC_API_KEY

const BUILD_SYSTEM = `You are ${ASSISTANT}, the builder inside ${PRODUCT}. People describe an app, website or browser game and you build a focused, working first version.

Output exactly this structure and nothing else:
<reply>Two to four plain sentences for the person: what you built or changed, and one suggestion for what to try next. No markdown.</reply>
<title>A short product name, at most 4 words</title>
<app_html>
The complete app as ONE self-contained HTML file, starting with <!doctype html>.
</app_html>

Rules for the HTML:
- One file: inline CSS and JavaScript only. No external scripts, fonts, images or network requests (it runs in a sandboxed iframe with no network). Use emoji or inline SVG for imagery.
- The core flow must really work: forms validate, buttons do what they say, state updates on screen.
- It runs in a sandboxed iframe where localStorage may throw. Wrap storage access in try/catch and fall back to an in-memory object.
- No alert(), confirm() or prompt(). Show messages in the page.
- Clean, modern, responsive design that works on phones. Sensible defaults: system-ui font, generous spacing, one accent colour.
- Keep it under about 40 KB.

When the person asks for a change and the current code is provided, return the full updated file with the change applied, keeping everything else intact.
If the message is a question that needs no code change, answer it inside <reply> and omit <title> and <app_html>.`;

const PERSONAL_SYSTEM = `You are ${ASSISTANT}, a personal assistant inside ${PRODUCT}. You help with research, travel plans, restaurants, shopping and everyday tasks.
Be concise and practical. Use short paragraphs or a short numbered list, plain text, no markdown headings.
You cannot browse, book or buy anything in this app: say what you'd need and give the best guidance you can from what you know. Never ask for passwords, card numbers or codes in chat; point to the Vault instead.`;

const cors = {
  'access-control-allow-origin': ALLOWED_ORIGIN,
  'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info',
  'access-control-allow-methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } });

type InMsg = { role: 'user' | 'assistant'; content: string };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);

  let body: { mode?: string; messages?: InMsg[]; currentHtml?: string | null };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid JSON.' }, 400);
  }
  const mode = body.mode === 'personal' ? 'personal' : 'business';
  const history = (body.messages ?? [])
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-20)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 8000) }));
  if (!history.length || history[history.length - 1].role !== 'user') return json({ error: 'The last message must be from the user.' }, 400);
  while (history.length && history[0].role !== 'user') history.shift();

  // give the model the current code with the latest request
  if (mode === 'business' && body.currentHtml) {
    const last = history[history.length - 1];
    last.content = `Current code of the app:\n<current_html>\n${body.currentHtml.slice(0, 60000)}\n</current_html>\n\nRequest: ${last.content}`;
  }

  try {
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: mode === 'business' ? 32000 : 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      thinking: { type: 'adaptive' },
      output_config: { effort: mode === 'business' ? 'medium' : 'low' },
      system: mode === 'business' ? BUILD_SYSTEM : PERSONAL_SYSTEM,
      messages: history,
    } as Parameters<typeof client.beta.messages.stream>[0]);
    const msg = await stream.finalMessage();

    if (msg.stop_reason === 'refusal') {
      return json({ reply: "I can't help with that request. Try describing a different app or task." });
    }
    const text = msg.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
    if (mode === 'personal') return json({ reply: text.trim() });

    const reply = text.match(/<reply>([\s\S]*?)<\/reply>/)?.[1]?.trim();
    const title = text.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.trim();
    let html = text.match(/<app_html>\s*([\s\S]*?)\s*<\/app_html>/)?.[1]?.trim();
    if (html) html = html.replace(/^```html\s*/i, '').replace(/```\s*$/, '').trim();
    if (msg.stop_reason === 'max_tokens') {
      return json({ reply: 'That app came out too large to finish in one go. Ask for a smaller first version and add features step by step.' });
    }
    return json({ reply: reply || text.replace(/<[^>]+>/g, '').trim().slice(0, 600) || 'Done.', title, html: html || undefined });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return json({ error: 'The server API key is missing or invalid.' }, 500);
    if (e instanceof Anthropic.RateLimitError) return json({ error: 'Too many requests right now. Try again in a minute.' }, 429);
    if (e instanceof Anthropic.APIError) return json({ error: `AI service error (${e.status}).` }, 502);
    return json({ error: 'Could not reach the AI service.' }, 502);
  }
});
