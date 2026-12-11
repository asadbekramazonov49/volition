import { useEffect, useMemo, useRef, useState } from 'react';
import { A } from '../brand';
import { ask, aiMode } from '../ai';
import { checkHtml } from '../check';
import { go, replace } from '../router';
import { getDB, uid, update, useDB, type Conversation, type Mode, type Project, type Step } from '../store';
import { useToast } from '../components/ui';

const IDEAS: Record<Mode, string[]> = {
  business: ['Build a booking site for my barbershop', 'Make an online store for handmade candles', 'Create a browser game for kids', 'A landing page for my tutoring service'],
  personal: ['Plan a weekend trip to Samarkand', 'Find a restaurant for 4 on Friday', 'Help me choose a laptop under $800', 'Explain how index funds work'],
};

function params(route: string) {
  return new URLSearchParams(route.split('?')[1] || '');
}

const STEP_LABELS = ['Understand the goal and plan the build', 'Write the application code', 'Run checks on the main flow', 'Start the live preview'];

function setSteps(projectId: string, fn: (s: Step[]) => void, status?: Project['status']) {
  update((d) => {
    const p = d.projects.find((x) => x.id === projectId);
    if (!p) return;
    fn(p.steps);
    if (status) p.status = status;
    p.updatedAt = Date.now();
  });
}

export function Workspace({ route }: { route: string }) {
  const db = useDB();
  const say = useToast();
  const q = params(route);
  const [mode, setMode] = useState<Mode>((q.get('mode') as Mode) || 'business');
  const [convId, setConvId] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<'preview' | 'computer' | 'code'>('preview');
  const msgsRef = useRef<HTMLDivElement>(null);

  // pick the conversation from the URL: ?c=id, ?project=id, ?new=1, else the latest in this mode
  useEffect(() => {
    const c = q.get('c');
    const pid = q.get('project');
    const m = (q.get('mode') as Mode) || null;
    if (m) setMode(m);
    if (q.get('new')) {
      setConvId(null);
      return;
    }
    if (c && db.conversations.some((x) => x.id === c)) {
      const conv = db.conversations.find((x) => x.id === c)!;
      setMode(conv.mode);
      setConvId(c);
      return;
    }
    if (pid) {
      const conv = db.conversations.find((x) => x.projectId === pid);
      if (conv) {
        setMode('business');
        setConvId(conv.id);
        return;
      }
    }
    const latest = [...db.conversations].filter((x) => x.mode === (m || mode)).sort((a, b) => b.updatedAt - a.updatedAt)[0];
    setConvId(latest?.id || null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  const conv: Conversation | undefined = db.conversations.find((x) => x.id === convId);
  const project: Project | undefined = db.projects.find((p) => p.id === conv?.projectId);

  useEffect(() => {
    msgsRef.current?.scrollTo({ top: 1e9, behavior: 'smooth' });
  }, [conv?.messages.length, busy]);

  const switchMode = (m: Mode) => {
    if (busy) return;
    setMode(m);
    go(`/workspace?mode=${m}`);
  };

  async function send(raw?: string) {
    const msg = (raw ?? text).trim();
    if (!msg || busy) return;
    setText('');
    setBusy(true);

    let id = convId;
    if (!id || !getDB().conversations.some((x) => x.id === id)) {
      id = uid();
      const nid = id;
      update((d) => {
        d.conversations.push({ id: nid, mode, messages: [], updatedAt: Date.now() });
      });
      setConvId(nid);
      replace(`/workspace?c=${nid}`);
    }
    const cid = id;
    update((d) => {
      const c = d.conversations.find((x) => x.id === cid)!;
      c.messages.push({ role: 'user', text: msg, at: Date.now() });
      c.updatedAt = Date.now();
    });

    const addReply = (t: string) =>
      update((d) => {
        const c = d.conversations.find((x) => x.id === cid)!;
        c.messages.push({ role: 'assistant', text: t, at: Date.now() });
        c.updatedAt = Date.now();
      });

    const c0 = getDB().conversations.find((x) => x.id === cid)!;
    try {
      if (mode === 'personal') {
        const r = await ask('personal', c0.messages);
        addReply(r.reply);
        return;
      }

      // business: create or reuse the project and walk through the steps
      let pid = c0.projectId;
      if (!pid) {
        pid = uid();
        const npid = pid;
        update((d) => {
          d.projects.push({
            id: npid,
            title: 'New project',
            prompt: msg,
            html: '',
            status: 'planning',
            steps: [],
            createdAt: Date.now(),
            updatedAt: Date.now(),
          });
          d.conversations.find((x) => x.id === cid)!.projectId = npid;
        });
      }
      const p = pid;
      setTab('computer');
      setSteps(p, (s) => {
        s.length = 0;
        STEP_LABELS.forEach((label, i) => s.push({ label, state: i === 0 ? 'running' : 'pending' }));
      }, 'planning');

      const current = getDB().projects.find((x) => x.id === p)!.html;
      const r = await ask('business', getDB().conversations.find((x) => x.id === cid)!.messages, current || undefined);

      if (!r.html) {
        // the assistant answered without changing the code
        setSteps(p, (s) => {
          s[0].state = 'done';
          s[0].detail = 'No code change needed for this message.';
          for (let i = 1; i < s.length; i++) s[i].state = current ? 'done' : 'pending';
        }, current ? 'preview running' : 'planning');
        addReply(r.reply);
        if (current) setTab('preview');
        return;
      }

      setSteps(p, (s) => {
        s[0].state = 'done';
        s[1].state = 'running';
      });
      await new Promise((res) => setTimeout(res, 450));
      update((d) => {
        const pr = d.projects.find((x) => x.id === p)!;
        pr.html = r.html!;
        if (r.title) pr.title = r.title;
        pr.status = 'code written';
        pr.steps[1].state = 'done';
        pr.steps[1].detail = `${(r.html!.length / 1024).toFixed(1)} KB, one HTML file`;
        pr.steps[2].state = 'running';
      });

      const check = await checkHtml(r.html);
      if (!check.ok) {
        setSteps(p, (s) => {
          s[2].state = 'failed';
          s[2].detail = check.errors.slice(0, 3).join(' · ');
        }, 'failed');
        addReply(`${r.reply}\n\nA check failed: ${check.errors[0]} Ask me to fix it and I'll try again.`);
        setTab('computer');
        return;
      }
      setSteps(p, (s) => {
        s[2].state = 'done';
        s[2].detail = `Page loaded with ${check.elements} elements and no script errors.`;
        s[3].state = 'done';
        s[3].detail = 'Preview is running.';
      }, 'preview running');
      addReply(r.reply);
      setTab('preview');
    } catch (e) {
      const m = (e as Error).message || 'Something went wrong.';
      addReply(`Sorry, I couldn't finish that: ${m}`);
      const pid = getDB().conversations.find((x) => x.id === cid)?.projectId;
      if (pid)
        setSteps(pid, (s) => {
          const r = s.find((x) => x.state === 'running');
          if (r) {
            r.state = 'failed';
            r.detail = m;
          }
        }, 'failed');
    } finally {
      setBusy(false);
    }
  }

  const download = () => {
    if (!project?.html) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([project.html], { type: 'text/html' }));
    a.download = (project.title || 'project').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.html';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const openTab = () => {
    if (!project?.html) return;
    const w = window.open(URL.createObjectURL(new Blob([project.html], { type: 'text/html' })), '_blank', 'noopener');
    if (!w) say('Allow pop-ups to open the preview in a new tab.');
  };

  const msgs = conv?.messages || [];
  const recent = useMemo(
    () => [...db.conversations].filter((c) => c.mode === mode && c.messages.length).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 6),
    [db.conversations, mode],
  );

  return (
    <div className="ws">
      <section className="ws-chat" aria-label="Conversation">
        <div className="ws-top">
          <div className="seg" role="group" aria-label="Mode">
            <button aria-pressed={mode === 'business'} onClick={() => switchMode('business')}>
              Build
            </button>
            <button aria-pressed={mode === 'personal'} onClick={() => switchMode('personal')}>
              Personal
            </button>
          </div>
          <span style={{ flex: 1 }} />
          <span className={'pill ' + (aiMode === 'live' ? 'ok' : '')} title={aiMode === 'demo' ? 'Scripted replies. Add an assistant URL to turn on live AI.' : 'Live AI'}>
            {aiMode === 'live' ? 'Live AI' : 'Demo AI'}
          </span>
        </div>

        <div className="msgs" ref={msgsRef}>
          {!msgs.length && (
            <div className="arrive">
              <div className="msg assistant">
                <div className="who">{A}</div>
                {mode === 'business'
                  ? `Hi${db.user ? ' ' + db.user.name.split(' ')[0] : ''}. What do you want to build? Describe it in a sentence: who it's for and what they should be able to do.`
                  : `Hi${db.user ? ' ' + db.user.name.split(' ')[0] : ''}. What can I help with today? Research, travel, restaurants, shopping or tasks in your connected apps.`}
              </div>
              <div className="suggest">
                {IDEAS[mode].map((i) => (
                  <button key={i} onClick={() => send(i)}>
                    {i}
                  </button>
                ))}
              </div>
              {recent.length > 0 && (
                <div style={{ marginTop: 28 }}>
                  <div className="note" style={{ marginBottom: 6 }}>
                    Recent conversations
                  </div>
                  {recent.map((c) => (
                    <div key={c.id}>
                      <a href={`#/workspace?c=${c.id}`} style={{ fontSize: 14 }}>
                        {c.messages[0]?.text.slice(0, 60)}
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={'msg arrive ' + m.role}>
              {m.role === 'assistant' && <div className="who">{A}</div>}
              {m.text}
            </div>
          ))}
          {busy && (
            <div className="msg assistant">
              <div className="who">{A}</div>
              <span className="dots">{mode === 'business' ? 'Working' : 'Thinking'}</span>
            </div>
          )}
        </div>

        <form
          className="composer"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <label className="sr-only" htmlFor="prompt">
            Message {A}
          </label>
          <textarea
            id="prompt"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder={mode === 'business' ? (project ? 'Ask for a change…' : 'Describe the app you want…') : 'Ask anything…'}
          />
          <div className="bar">
            <span className="note">Never paste passwords or keys here. Use the Vault.</span>
            <button className="cta small" disabled={busy || !text.trim()}>
              Send
            </button>
          </div>
        </form>
      </section>

      <section className="ws-out" aria-label="Output">
        {mode === 'personal' ? (
          <div className="blank">
            <div>
              <h2>Personal mode</h2>
              <p>
                {A} helps with everyday tasks here. Anything that books, buys or sends is prepared for your approval first.
              </p>
              <p className="note">
                Connected apps: {db.connections.filter((c) => c.connected).length || 'none yet'} ·{' '}
                <a href="#/connections">Manage connections</a>
              </p>
            </div>
          </div>
        ) : !project ? (
          <div className="blank">
            <div>
              <h2>Your build appears here</h2>
              <p>Describe an app on the left. You'll see each step on the Computer tab and a running preview when it's ready.</p>
            </div>
          </div>
        ) : (
          <>
            <div className="tabs" role="tablist">
              {(['preview', 'computer', 'code'] as const).map((t) => (
                <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
                  {t === 'preview' ? 'Preview' : t === 'computer' ? 'Computer' : 'Code'}
                </button>
              ))}
              <span className="spacer" />
              <StatusPill status={project.status} />
              <button onClick={openTab} disabled={!project.html} title="Open in a new tab">
                Open ↗
              </button>
              <button onClick={download} disabled={!project.html}>
                Download
              </button>
            </div>
            {tab === 'preview' &&
              (project.html ? (
                <div className="frame-wrap">
                  <iframe title={`${project.title} preview`} sandbox="allow-scripts allow-forms allow-modals" srcDoc={project.html} />
                </div>
              ) : (
                <div className="blank">
                  <p>The preview starts once the code is written and checked.</p>
                </div>
              ))}
            {tab === 'computer' && (
              <div className="computer" aria-live="polite">
                <div style={{ color: '#9aa29a', marginBottom: 14 }}>
                  {A}'s computer · project "{project.title}"
                </div>
                {project.steps.map((s, i) => (
                  <div key={i} className="line">
                    <span className={'s-' + s.state}>{s.state === 'done' ? '✓' : s.state === 'running' ? '…' : s.state === 'failed' ? '✕' : '○'}</span>
                    <span>
                      {s.label}
                      {s.detail && <div style={{ color: '#8a8f8a' }}>{s.detail}</div>}
                    </span>
                  </div>
                ))}
              </div>
            )}
            {tab === 'code' && <pre className="code">{project.html || 'No code yet.'}</pre>}
          </>
        )}
      </section>
    </div>
  );
}

export function StatusPill({ status }: { status: Project['status'] }) {
  const cls = status === 'preview running' || status === 'checks passed' ? 'ok' : status === 'failed' ? 'bad' : 'run';
  return <span className={'pill ' + cls}>{status}</span>;
}
