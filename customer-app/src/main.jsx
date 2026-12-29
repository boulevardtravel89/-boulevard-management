import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';

// Reload once when a new version is published, so installed apps don't stay on the old one
registerSW({ immediate: true });

const redirect = sessionStorage.getItem('spa-redirect');
if (redirect) sessionStorage.removeItem('spa-redirect');

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter basename="/-boulevard-management">
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
