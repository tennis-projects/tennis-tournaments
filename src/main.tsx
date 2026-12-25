import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App';
import { DataProvider } from './hooks/data';
import { LangProvider } from './i18n';
import './hooks/install'; // ловим событие установки как можно раньше
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <LangProvider>
        <DataProvider>
          <App />
        </DataProvider>
      </LangProvider>
    </BrowserRouter>
  </StrictMode>,
);

// служебный файл для установки на телефон (только на настоящем сайте, не при разработке)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* без него сайт работает так же, просто не предложит установку на некоторых телефонах */
    });
  });
}
