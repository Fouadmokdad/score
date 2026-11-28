import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import './index.css';
import { registerSW } from 'virtual:pwa-register';
import { AndroidBackButton } from './components/AndroidBackButton';
import { ConfirmProvider } from './components/ConfirmDialog';

// New versions wait quietly and apply the next time the app is opened (or via the refresh button).
registerSW({ immediate: true, onNeedRefresh() {} });

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HashRouter>
      <ConfirmProvider>
        <AndroidBackButton />
        <App />
      </ConfirmProvider>
    </HashRouter>
  </React.StrictMode>
);
