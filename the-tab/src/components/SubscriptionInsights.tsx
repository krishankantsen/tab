import { useEffect, useMemo, useState } from 'react';
import { Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CalendarDays, Clock3, LockKeyhole, Scissors, TrendingDown } from 'lucide-react';
import type { TabItem, TabMetrics } from '../types/tab';
import { currency, CATEGORY_LABELS } from '../data/catalog';
import { formatCurrency, toMonthlyCost } from '../utils/tabCalculator';
import type { Plan } from './ProGate';

type Renewal = { date: string; trial: boolean };

/** Local-first overview. Charts are derived from saved snapshots, never fabricated history. */
export function SubscriptionInsights({ metrics, items, plan, onSlash }: {
  metrics: TabMetrics;
  items: TabItem[];
  plan: Plan;
  onSlash: (id: string) => void;
}) {
  const [history, setHistory] = useState<Record<string, number>>({});
  const [renewals, setRenewals] = useState<Record<string, Renewal>>({});

  useEffect(() => {
    const read = () => {
      try { setHistory(JSON.parse(localStorage.getItem('tab-history-v1-' + currency) || '{}')); } catch { setHistory({}); }
      try { setRenewals(JSON.parse(localStorage.getItem('tab-renewals-v1-' + currency) || '{}')); } catch { setRenewals({}); }
    };
    read();
    window.addEventListener('tab-data-changed', read);
    window.addEventListener('storage', read);
    return () => { window.removeEventListener('tab-data-changed', read); window.removeEventListener('storage', read); };
  }, []);

  const active = useMemo(() => items.filter(item => !item.cut), [items]);
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const upcoming = active.flatMap(item => {
    const record = renewals[item.id];
    if (!record?.date) return [];
    const date = Date.parse(record.date + 'T00:00:00Z');
    if (!Number.isFinite(date)) return [];
    return [{ item, record, days: Math.round((date - today) / 86400000) }];
  }).filter(entry => entry.days >= 0).sort((a, b) => a.days - b.days);
  const next = upcoming[0];
  const trials = upcoming.filter(entry => entry.record.trial);
  const historyPoints = Object.entries(history).filter((entry): entry is [string,number] => /^\d{4}-\d{2}$/.test(entry[0]) && typeof entry[1] === 'number' && Number.isFinite(entry[1])).sort(([a],[b]) => a.localeCompare(b));
  const prior = historyPoints.length ? historyPoints[historyPoints.length - 1][1] : null;
  const difference = prior === null ? null : prior - metrics.activeMonthly;
  const trend = (plan === 'free' ? historyPoints.slice(-3) : historyPoints.slice(-12)).map(([month, amount]) => ({ month, amount }));
  const categories = metrics.categoryBreakdown.map((entry, index) => ({ ...entry, color: ['#D4FF4F', '#FFF5DC', '#9B9BA3', '#E2533B', '#9CC22E', '#2A2A30', '#1B1B1F'][index % 7] }));

  return <section className="space-y-5" aria-label="Spending insights">
    <div className="insight-mini-grid">
      <article className="insight-mini"><CalendarDays size={19} aria-hidden="true"/><span>Next renewal</span><strong>{next ? `In ${next.days} ${next.days===1?'day':'days'}` : 'No dates yet'}</strong><small>{next ? `${next.item.name} · ${formatCurrency(toMonthlyCost(next.item.price, next.item.frequency))}/mo` : 'Add dates in Renewals'}</small></article>
      <article className="insight-mini"><Clock3 size={19} aria-hidden="true"/><span>Active free trials</span><strong>{trials.length}</strong><small>{trials.length ? 'Don’t let the trial win.' : 'No trial endings tracked'}</small></article>
      <article className="insight-mini"><TrendingDown size={19} aria-hidden="true"/><span>Since last snapshot</span><strong className={difference !== null && difference >= 0 ? 'text-lime' : ''}>{difference === null ? '—' : formatCurrency(Math.abs(difference))}</strong><small>{difference === null ? 'Save a monthly snapshot first' : difference >= 0 ? 'Less per month' : 'More per month'}</small></article>
    </div>
    <div className="pro-grid">
      <article className="pro-panel insight-chart"><h2>Spend by category</h2>{categories.length ? <><div className="h-60" role="img" aria-label="Donut chart showing spending by category"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categories} dataKey="monthly" nameKey="label" innerRadius="62%" outerRadius="84%" paddingAngle={3} stroke="none">{categories.map(entry => <Cell key={entry.category} fill={entry.color}/>)}</Pie><Tooltip formatter={(value) => formatCurrency(Number(value))} contentStyle={{background:'#141417',borderColor:'#2A2A30',borderRadius:12,color:'#FFF5DC'}}/></PieChart></ResponsiveContainer></div><div className="insight-legend">{categories.map(entry => <span key={entry.category}><i style={{background:entry.color}}/>{CATEGORY_LABELS[entry.category]} <b>{Math.round(entry.percentage)}%</b></span>)}</div></> : <p className="text-mute">Nothing here yet. Add a subscription to start the chart.</p>}</article>
      <article className="pro-panel insight-chart"><div className="flex items-center justify-between gap-2"><h2>Monthly history</h2>{plan === 'free' && <span className="pro-badge">PRO · FULL HISTORY</span>}</div>{trend.length ? <div className="relative"><div className="h-60" role="img" aria-label="Line chart of saved monthly spending"><ResponsiveContainer width="100%" height="100%"><LineChart data={trend} margin={{top:12,right:14,bottom:8,left:-20}}><XAxis dataKey="month" tick={{fill:'#9B9BA3',fontSize:11}} axisLine={false} tickLine={false}/><YAxis tick={{fill:'#9B9BA3',fontSize:11}} tickFormatter={value => `${Math.round(value/1000)}k`} axisLine={false} tickLine={false}/><Tooltip formatter={(value)=>formatCurrency(Number(value))} contentStyle={{background:'#141417',borderColor:'#2A2A30',borderRadius:12,color:'#FFF5DC'}}/><Line type="monotone" dataKey="amount" stroke="#D4FF4F" strokeWidth={3} dot={{r:4,fill:'#D4FF4F'}}/></LineChart></ResponsiveContainer></div>{plan === 'free' && historyPoints.length > 3 && <a className="history-lock" href="/pricing"><LockKeyhole size={17}/> Unlock full history</a>}</div> : <div className="insight-empty"><p>No snapshots yet. Save one in Renewals to see your actual spending trend.</p></div>}</article>
    </div>
    <article className="pro-panel offender-card"><div><span className="landing-kicker">THE BIGGEST OFFENDER</span><h2>{metrics.topOffender?.name || 'Your tab is clear.'}</h2><p>{metrics.topOffender ? `${formatCurrency(metrics.topOffender.monthly)}/month · ${formatCurrency(metrics.topOffender.monthly*12)}/year` : 'No subscriptions to slash. Enjoy the quiet.'}</p></div>{metrics.topOffender && <button className="workspace-primary" onClick={() => onSlash(metrics.topOffender!.id)}><Scissors size={17}/> Slash it</button>}</article>
  </section>;
}
