import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './index.css';

const redirect = sessionStorage.getItem('spa-redirect');
if (redirect) sessionStorage.removeItem('spa-redirect');

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter basename="/-boulevard-management">
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
