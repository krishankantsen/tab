import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

/**
 * Mount the application and initialize Vercel's monitoring components.
 *
 * Analytics records page views, while Speed Insights collects real-user
 * performance metrics. Both components are mounted once at the application
 * root so they remain active throughout the app.
 */
createRoot(document.getElementById('root')!).render(
  <>
    <App />
    <Analytics />
    <SpeedInsights />
  </>,
);
