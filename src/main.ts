import './styles/app.css';
import { AppController } from './ui/appController';

const appRoot = document.getElementById('app');
if (appRoot) {
  new AppController(appRoot);
}

// Register offline PWA Service Worker on http/https (skipped cleanly in standalone file:// mode)
if (
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  (window.location.protocol === 'https:' || window.location.protocol === 'http:')
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Ignore SW registration failure in restricted environments
    });
  });
}
