import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { installErrorReports } from './net/reports.ts';
import { soloPage } from './net/soloPage.ts';

// Before the first render, so a throw while the shell mounts is reported too.
// Not from a solo page (#2515), which has no server to report it to.
if (!soloPage()) installErrorReports();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
