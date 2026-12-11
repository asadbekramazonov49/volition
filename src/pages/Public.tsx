import type { ReactNode } from 'react';
import { A, B, BRAND } from '../brand';
import { href } from '../router';
import { Logo, SiteFooter, useSignIn, useToast } from '../components/ui';
import { getDB } from '../store';

function PublicHeader() {
  const signIn = useSignIn();
  const say = useToast();
  const user = getDB().user;
  const share = async () => {
    const url = location.href.split('#')[0];
    try {
      if (navigator.share) return await navigator.share({ title: B, text: `Build your idea with ${A} on ${B}.`, url });
      await navigator.clipboard.writeText(url);
      say('Link copied.');
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') say('Could not share. Copy the address from your browser.');
    }
  };
  return (
    <header>
      <a className="brand" href={href('/')} aria-label={`${B} home`}>
        <Logo />
      </a>
      <nav aria-label="Account">
        {user?.verified ? <a href={href('/workspace')}>Open workspace</a> : <button onClick={() => signIn()}>Log in</button>}
        <button type="button" onClick={share}>
          Share {B}
        </button>
      </nav>
    </header>
  );
}

export function Landing() {
  const signIn = useSignIn();
  return (
    <div className="landing">
      <PublicHeader />
      <main id="content">
        <div className="home-intro">
          <h1>
            <strong>One sentence in. A working app out.</strong>
          </h1>
          <p className="intro-copy">
            Tell {A} about the app, website or game you have in mind. {A} plans it, writes the code, checks that the main
            flow works and puts a running preview in front of you within minutes.
          </p>
          <p className="possibilities">
            Not just a code dump. {A} keeps a log of every step, so you can see what was written, what passed and what is
            still left before your <span className="home-task">first version</span> is ready. Keep refining it in the same
            conversation until it feels right.
          </p>
          <p className="intro-copy">
            Personal mode helps with everyday things too: research, trips, restaurants and errands in your connected apps.
          </p>
          <button className="cta" onClick={() => signIn('/workspace?mode=business')}>
            Start building with {A}
          </button>
          <div className="entry-action">
            <button className="cta" onClick={() => signIn('/workspace?mode=personal')}>
              Chat with {A}
            </button>
            <p className="caption">For everyday tasks, start a conversation in personal mode.</p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function DocPage({ children }: { children: ReactNode }) {
  return (
    <div className="landing">
      <PublicHeader />
      <article className="doc">{children}</article>
      <SiteFooter />
    </div>
  );
}

export function About() {
  const signIn = useSignIn();
  return (
    <DocPage>
      <h1>From an idea to something people can use</h1>
      <p>
        {B} puts building a product and running it into one conversation. Describe what you want to launch and {A} works
        towards a focused first version you can put in front of real users.
      </p>
      <h2>Describe the goal, not the chores</h2>
      <p>
        Ask for a booking page, a small online shop, a portfolio or a browser game. Say who it's for and what they should be
        able to do. {A} breaks that into steps, builds it, checks the main path through the app and shows you the result.
      </p>
      <h2>What {A} does in build mode</h2>
      <dl>
        <dt>Websites and first versions</dt>
        <dd>Pages, interface, app logic and the key user flows you need to test an idea.</dd>
        <dt>Apps and games</dt>
        <dd>Core interactions, running in a live preview you can click through.</dd>
        <dt>Refinement</dt>
        <dd>Change names, colours, copy or features by asking in the same conversation.</dd>
        <dt>Hand-off</dt>
        <dd>Download the code of any project at any time. It's a single file you can host anywhere.</dd>
      </dl>
      <h2>Follow every step</h2>
      <p>
        The Computer tab shows what {A} is doing as it works: planning, writing, checking, starting the preview. Each project
        records whether its code was written, its checks passed and its preview is running, so "done" always means something
        specific.
      </p>
      <h2>Your private details stay private</h2>
      <p>
        Passwords, keys and card details belong in the Vault, never in chat. In this demo, the Vault and every project are
        stored only in your own browser.
      </p>
      <h2>Personal mode</h2>
      <p>
        Personal mode helps with research, travel plans, restaurant ideas and shopping lists. Anything that books or buys is
        prepared for your approval first and is only final once the provider confirms it.
      </p>
      <h2>Connected tools</h2>
      <p>
        Connect services such as Google Workspace, Slack, Notion, Linear and Telegram from the Connections page. {A} only uses
        the access you grant, for the task you asked for.
      </p>
      <p style={{ marginTop: 40 }}>
        <button className="cta" onClick={() => signIn()}>
          Get started
        </button>
      </p>
    </DocPage>
  );
}

export function Privacy() {
  return (
    <DocPage>
      <h1>Privacy policy</h1>
      <p className="meta">Last updated: {new Date().toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
      <p>
        This is a demonstration site. It explains what {B} stores and why. Replace this text with your own policy before you
        launch a real service.
      </p>
      <h2>What is stored</h2>
      <p>
        Your name and email from sign-in, your conversations, your projects, Vault items and connection choices. In demo mode
        all of it is kept in your browser's local storage on this device and is never sent to a server.
      </p>
      <h2>AI requests</h2>
      <p>
        When live AI is turned on, the messages in a conversation, and the current project's code, are sent to the site's
        server and on to the AI provider to produce a reply. Vault items are never included.
      </p>
      <h2>Your choices</h2>
      <p>
        You can delete any project, conversation or Vault item, disconnect any service, or delete everything from the Account
        page.
      </p>
      <h2>Contact</h2>
      <p>Questions: {BRAND.contactEmail}</p>
    </DocPage>
  );
}

export function Terms() {
  return (
    <DocPage>
      <h1>Terms of service</h1>
      <p className="meta">Last updated: {new Date().toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
      <p>These are example terms for a demonstration site. Replace them with your own before launching a real service.</p>
      <h2>Using {B}</h2>
      <p>
        {B} is a demo. Features and availability can change. A feature appearing in the interface does not mean a real
        account is connected or that a task was completed by a third party.
      </p>
      <h2>AI output</h2>
      <p>
        {A} uses AI and can make mistakes. Review generated code and answers before relying on them. {B} is not a source of
        medical, legal or financial advice.
      </p>
      <h2>Approvals</h2>
      <p>
        Anything that would send a message, book or buy something is shown to you first. Approving one action is not
        permission for any other.
      </p>
      <h2>Your content</h2>
      <p>You own what you build. You're responsible for what you publish and for having the rights to the content you use.</p>
    </DocPage>
  );
}

export function NotFound() {
  return (
    <DocPage>
      <h1>Page not found</h1>
      <p>
        <a href={href('/')}>Go to the home page</a>
      </p>
    </DocPage>
  );
}
