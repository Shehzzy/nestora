import { Link } from 'react-router-dom';
import { Clock, Building, Users, MessageSquare } from 'lucide-react';
import { PageTitle, StatCard, Card, Badge } from '../../components/ui/Misc';
import { AsyncBoundary } from '../../components/ui/States';
import Button from '../../components/ui/Button';
import { useFetch } from '../../hooks/useFetch';
import { api } from '../../lib/api';
import { STATUS_LABEL, STATUS_TONE } from '../../lib/listings';
import { capitalize } from '../../lib/format';

export default function Overview() {
  const state = useFetch(() => api.get('/listings/admin/stats'), []);
  return (
    <>
      <PageTitle title="Platform overview" subtitle="Listings, users and demand" />
      <AsyncBoundary state={state}>
        {(s) => {
          const max = Math.max(1, ...s.cities.map((c) => c.count));
          return (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard icon={Clock} label="Awaiting review" value={s.listings.pending || 0} hint={s.listings.pending ? <Link to="/admin/listings?status=pending" className="underline">Review now</Link> : 'Queue is clear'} tone="amber" />
                <StatCard icon={Building} label="Live listings" value={s.listings.approved || 0} />
                <StatCard icon={Users} label="Users" value={Object.values(s.users).reduce((a, b) => a + b, 0)} hint={Object.entries(s.users).map(([r, n]) => `${n} ${r}${n > 1 ? 's' : ''}`).join(' · ')} tone="violet" />
                <StatCard icon={MessageSquare} label="Enquiries" value={s.enquiries} hint={`${s.enquiriesThisWeek} in the last 7 days`} tone="blue" />
              </div>
              <div className="grid gap-6 lg:grid-cols-2">
                <Card className="p-5">
                  <h2 className="font-semibold text-slate-900">Listings by status</h2>
                  <ul className="mt-4 space-y-2">
                    {Object.keys(STATUS_LABEL).map((k) => (
                      <li key={k} className="flex items-center justify-between text-sm">
                        <Badge tone={STATUS_TONE[k]}>{STATUS_LABEL[k]}</Badge>
                        <Link to={`/admin/listings?status=${k}`} className="font-semibold hover:text-brand-700">{s.listings[k] || 0}</Link>
                      </li>
                    ))}
                  </ul>
                </Card>
                <Card className="p-5">
                  <h2 className="font-semibold text-slate-900">Live listings by city</h2>
                  <ul className="mt-4 space-y-3">
                    {s.cities.map((c) => (
                      <li key={c.city} className="text-sm">
                        <div className="flex justify-between"><span>{capitalize(c.city)}</span><span className="font-medium">{c.count}</span></div>
                        <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand-500" style={{ width: `${(c.count / max) * 100}%` }} /></div>
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
              <Button to="/admin/listings?status=pending">Open moderation queue</Button>
            </div>
          );
        }}
      </AsyncBoundary>
    </>
  );
}
