import { useState } from 'react';
import { A, B } from '../brand';
import { go, href } from '../router';
import { signOut, uid, update, useDB, type VaultItem } from '../store';
import { useToast } from '../components/ui';
import { StatusPill } from './Workspace';

const ago = (t: number) => {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(t).toLocaleDateString();
};

function Heading({ title, intro }: { title: string; intro: string }) {
  return (
    <div className="page-heading">
      <h1>{title}</h1>
      <p>{intro}</p>
    </div>
  );
}

export function Projects() {
  const db = useDB();
  const list = [...db.projects].sort((a, b) => b.updatedAt - a.updatedAt);
  const remove = (id: string, title: string) => {
    if (!confirm(`Delete "${title}"? Its conversation is deleted too.`)) return;
    update((d) => {
      d.projects = d.projects.filter((p) => p.id !== id);
      d.conversations = d.conversations.filter((c) => c.projectId !== id);
    });
  };
  return (
    <main className="workspace-main">
      <Heading title="Projects" intro={`Everything ${A} has built for you. Open one to keep refining it, or download its code.`} />
      <div className="section-top">
        <h2>Your projects</h2>
        <a className="link-btn" href={href('/workspace?mode=business&new=1')}>
          New project
        </a>
      </div>
      {!list.length && (
        <p className="empty">
          No projects yet. <a href={href('/workspace?mode=business&new=1')}>Describe your first app</a>.
        </p>
      )}
      {list.map((p) => (
        <div className="row" key={p.id}>
          <div style={{ minWidth: 0 }}>
            <h3>{p.title}</h3>
            <p style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {p.prompt} · updated {ago(p.updatedAt)}
            </p>
          </div>
          <div className="actions">
            <StatusPill status={p.status} />
            <button className="cta small secondary" onClick={() => go(`/workspace?project=${p.id}`)}>
              Open
            </button>
            <button className="link-btn" style={{ fontSize: 14 }} onClick={() => remove(p.id, p.title)}>
              Delete
            </button>
          </div>
        </div>
      ))}
    </main>
  );
}

const KIND_HINT: Record<VaultItem['kind'], string> = {
  password: 'Password',
  'api key': 'Key or token',
  card: 'Card number',
  note: 'Secure note',
};

export function Vault() {
  const db = useDB();
  const say = useToast();
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [label, setLabel] = useState('');
  const [kind, setKind] = useState<VaultItem['kind']>('password');
  const [value, setValue] = useState('');
  const [adding, setAdding] = useState(false);

  const add = () => {
    if (!label.trim() || !value.trim()) return say('Give the item a name and a value.');
    update((d) => {
      d.vault.push({ id: uid(), label: label.trim(), kind, value: value.trim(), createdAt: Date.now() });
    });
    setLabel('');
    setValue('');
    setAdding(false);
    say('Saved to the Vault.');
  };
  const mask = (v: VaultItem) => (v.kind === 'card' ? '•••• •••• •••• ' + v.value.replace(/\s/g, '').slice(-4) : '•'.repeat(Math.min(14, v.value.length)));

  return (
    <main className="workspace-main">
      <Heading title="Vault" intro={`Passwords, keys and cards ${A} may need for a task. They never appear in chat.`} />
      <p className="note">Demo: Vault items are stored only in this browser, without encryption. Don't save real secrets here.</p>
      <div className="section-top">
        <h2>Saved items</h2>
        <button className="link-btn" onClick={() => setAdding((a) => !a)}>
          {adding ? 'Cancel' : 'Add item'}
        </button>
      </div>
      {adding && (
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <input className="field" placeholder="Name, e.g. Stripe test key" value={label} onChange={(e) => setLabel(e.target.value)} aria-label="Name" />
          <select className="field" value={kind} onChange={(e) => setKind(e.target.value as VaultItem['kind'])} aria-label="Type">
            <option value="password">Password</option>
            <option value="api key">API key</option>
            <option value="card">Card</option>
            <option value="note">Secure note</option>
          </select>
          <input
            className="field wide"
            type={kind === 'note' ? 'text' : 'password'}
            placeholder={KIND_HINT[kind]}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-label="Value"
            autoComplete="off"
          />
          <div className="wide">
            <button className="cta">Save</button>
          </div>
        </form>
      )}
      {!db.vault.length && !adding && <p className="empty">Nothing saved yet.</p>}
      {db.vault.map((v) => (
        <div className="row" key={v.id}>
          <div style={{ minWidth: 0 }}>
            <h3>{v.label}</h3>
            <p style={{ fontFamily: 'ui-monospace,Consolas,monospace', wordBreak: 'break-all' }}>
              {v.kind} · {shown[v.id] ? v.value : mask(v)}
            </p>
          </div>
          <div className="actions">
            <button className="link-btn" style={{ fontSize: 14 }} onClick={() => setShown((s) => ({ ...s, [v.id]: !s[v.id] }))}>
              {shown[v.id] ? 'Hide' : 'Show'}
            </button>
            <button
              className="link-btn"
              style={{ fontSize: 14 }}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(v.value);
                  say('Copied.');
                } catch {
                  say('Could not copy.');
                }
              }}
            >
              Copy
            </button>
            <button
              className="link-btn"
              style={{ fontSize: 14 }}
              onClick={() =>
                confirm(`Delete "${v.label}"?`) &&
                update((d) => {
                  d.vault = d.vault.filter((x) => x.id !== v.id);
                })
              }
            >
              Delete
            </button>
          </div>
        </div>
      ))}
    </main>
  );
}

const SERVICES: { id: string; name: string; does: string; scope: string }[] = [
  { id: 'google', name: 'Google Workspace', does: 'Read and draft email, check your calendar, find files in Drive.', scope: 'Gmail, Calendar, Drive' },
  { id: 'slack', name: 'Slack', does: 'Read channels you choose and draft messages for approval.', scope: 'Selected channels' },
  { id: 'notion', name: 'Notion', does: 'Search pages and create new ones in a workspace you pick.', scope: 'Selected pages' },
  { id: 'linear', name: 'Linear', does: 'Create and update issues for your projects.', scope: 'Issues in one team' },
  { id: 'telegram', name: 'Telegram', does: `Chat with ${A} from Telegram.`, scope: 'Messages to the bot' },
  { id: 'github', name: 'GitHub', does: 'Push a project to a repository and publish it with Pages.', scope: 'One repository' },
];

export function Connections() {
  const db = useDB();
  const say = useToast();
  const isOn = (id: string) => db.connections.find((c) => c.id === id)?.connected;
  const toggle = (id: string, name: string) => {
    const on = !isOn(id);
    update((d) => {
      const c = d.connections.find((x) => x.id === id);
      if (c) {
        c.connected = on;
        c.at = Date.now();
      } else d.connections.push({ id, connected: on, at: Date.now() });
    });
    say(on ? `${name} connected (demo).` : `${name} disconnected.`);
  };
  return (
    <main className="workspace-main">
      <Heading title="Connections" intro={`Services ${A} can use for your tasks. ${A} only uses the access you grant, for the task you asked for.`} />
      <p className="note">Demo: connecting only marks the service as connected. No real account is linked.</p>
      <div className="section-top">
        <h2>Available services</h2>
        <span className="note">{db.connections.filter((c) => c.connected).length} connected</span>
      </div>
      {SERVICES.map((s) => (
        <div className="row" key={s.id}>
          <div>
            <h3>{s.name}</h3>
            <p>
              {s.does} Access: {s.scope}.
            </p>
          </div>
          <div className="actions">
            {isOn(s.id) && <span className="pill ok">connected</span>}
            <button className={'cta small' + (isOn(s.id) ? ' secondary' : '')} onClick={() => toggle(s.id, s.name)}>
              {isOn(s.id) ? 'Disconnect' : 'Connect'}
            </button>
          </div>
        </div>
      ))}
    </main>
  );
}

export function Account() {
  const db = useDB();
  const say = useToast();
  const exportAll = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }));
    a.download = `${B.toLowerCase()}-export.json`;
    a.click();
  };
  return (
    <main className="workspace-main">
      <Heading title="Account" intro="Your sign-in details and your data." />
      <div className="row">
        <div>
          <h3>{db.user?.name}</h3>
          <p>{db.user?.email}</p>
        </div>
        <div className="actions">
          <button
            className="cta small secondary"
            onClick={() => {
              signOut();
              go('/');
            }}
          >
            Log out
          </button>
        </div>
      </div>
      <div className="row">
        <div>
          <h3>Your data</h3>
          <p>
            {db.projects.length} projects · {db.conversations.length} conversations · {db.vault.length} Vault items
          </p>
        </div>
        <div className="actions">
          <button className="link-btn" style={{ fontSize: 14 }} onClick={exportAll}>
            Export
          </button>
          <button
            className="link-btn"
            style={{ fontSize: 14, color: '#a7372a' }}
            onClick={() => {
              if (!confirm('Delete all projects, conversations, Vault items and connections? This cannot be undone.')) return;
              update((d) => {
                d.projects = [];
                d.conversations = [];
                d.vault = [];
                d.connections = [];
              });
              say('Everything was deleted.');
            }}
          >
            Delete everything
          </button>
        </div>
      </div>
    </main>
  );
}
