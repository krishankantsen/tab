import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import '../src/index.css';
export const metadata: Metadata = { title: 'The Tab — Your subscription reality check', description: 'Track subscriptions, plan savings and see the true cost of your digital life.' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}<Analytics /><SpeedInsights /></body></html>;
}