import './index.css';
import { initI18n } from './i18n';

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  window.location.reload();
});

initI18n()
  .catch(() => undefined)
  .finally(() => {
    void import('./main');
  });