import { useEffect, useRef } from 'react';
import './texts.js';
import { mountArchive } from './archive.js';

// The book itself is authored as static HTML and plain JavaScript.
export default function App() {
  const archive = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!archive.current) return;
    return mountArchive(archive.current);
  }, []);

  return <div id="archive" data-app="true" ref={archive} />;
}
