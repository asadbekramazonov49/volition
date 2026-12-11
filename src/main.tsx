import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { B } from './brand';
import { go, useRoute } from './router';
import { useDB } from './store';
import { AppHeader, Providers, useSignIn } from './components/ui';
import { About, Landing, NotFound, Privacy, Terms } from './pages/Public';
import { Workspace } from './pages/Workspace';
import { Account, Connections, Projects, Vault } from './pages/Manage';

const APP_PAGES: Record<string, (p: { route: string }) => JSX.Element> = {
  '/workspace': Workspace,
  '/projects': Projects,
  '/vault': Vault,
  '/connections': Connections,
  '/account': Account,
};
const TITLES: Record<string, string> = {
  '/': `${B} — Turn your idea into a working app`,
  '/about': `About ${B}`,
  '/privacy': `Privacy policy · ${B}`,
  '/terms': `Terms of service · ${B}`,
  '/workspace': `Workspace · ${B}`,
  '/projects': `Projects · ${B}`,
  '/vault': `Vault · ${B}`,
  '/connections': `Connections · ${B}`,
  '/account': `Account · ${B}`,
};

function Gate({ route, path }: { route: string; path: string }) {
  const signIn = useSignIn();
  useEffect(() => {
    go('/');
    signIn(route);
  }, [route, signIn]);
  return <div className="sr-only">Sign in to open {path}</div>;
}

function App() {
  const [route, nav] = useRoute();
  const db = useDB();
  const path = route.split('?')[0];
  useEffect(() => {
    document.title = TITLES[path] || B;
  }, [path]);

  const Page = APP_PAGES[path];
  if (Page) {
    if (!db.user?.verified) return <Gate route={route} path={path} />;
    return (
      <>
        <AppHeader route={route} />
        <Page key={nav} route={route} />
      </>
    );
  }
  if (path === '/') return <Landing />;
  if (path === '/about') return <About />;
  if (path === '/privacy') return <Privacy />;
  if (path === '/terms') return <Terms />;
  return <NotFound />;
}

createRoot(document.getElementById('root')!).render(
  <Providers>
    <App />
  </Providers>,
);
