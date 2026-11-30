'use client';
import dynamic from 'next/dynamic';
// The legacy receipt and currency engine reads browser storage during initialization.
const Tab = dynamic(() => import('../src/App'), { ssr: false, loading: () => <main className="p-8 text-paper">Printing your tab…</main> });
export default function Page() { return <Tab />; }