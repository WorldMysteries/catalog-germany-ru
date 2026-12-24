import { useEffect } from 'react';
import page from './site.html?raw';

declare global {
  interface Window {
    ReaderApp?: { init: () => void };
  }
}

export default function App() {
  useEffect(() => {
    if (window.ReaderApp) {
      window.ReaderApp.init();
      return;
    }
    if (!document.querySelector('script[data-edition-app]')) {
      const script = document.createElement('script');
      script.src = './app.js';
      script.dataset.editionApp = 'true';
      document.body.appendChild(script);
    }
  }, []);

  return <div className="edition" dangerouslySetInnerHTML={{ __html: page }} />;
}
