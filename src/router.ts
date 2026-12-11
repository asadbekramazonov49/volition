import { useEffect, useState } from 'react';

// Hash routing so the site works on any static host (GitHub Pages included).
// Returns the route and a counter that changes on every navigation, even to the same address.
export function useRoute(): [string, number] {
  const read = () => location.hash.replace(/^#/, '') || '/';
  const [route, setRoute] = useState(read);
  const [nav, setNav] = useState(0);
  useEffect(() => {
    const on = () => {
      setRoute(read());
      setNav((n) => n + 1);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return [route, nav];
}

// Change the address without a navigation (no remount).
export function replace(path: string) {
  history.replaceState(null, '', '#' + path);
}

export function go(path: string) {
  location.hash = path;
}

export const href = (path: string) => '#' + path;
