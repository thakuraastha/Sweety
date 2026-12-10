import { lazy, Suspense, useEffect, useState } from 'react';
import ReportCard from '../components/ReportCard';
import { api } from '../api/client';
import { todayString } from '../utils/dates';

// The chart library is large, so it is only downloaded when the reports page opens.
const MonthChart = lazy(() => import('../components/MonthChart'));

export default function ReportsPage() {
  const today = todayString();
  const [date, setDate] = useState(today);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!date) return undefined;
    let cancelled = false; // ignore responses for an older date if the user changes it quickly

    async function load() {
      setLoading(true);
      setError('');
      try {
        const [daily, monthToDate, monthly, trend] = await Promise.all([
          api.getReport('daily', date),
          api.getReport('month-to-date', date),
          api.getReport('monthly', date),
          api.getTrend(date),
        ]);
        if (!cancelled) setData({ daily, monthToDate, monthly, trend });
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [date]);

  return (
    <div className="page">
      <div className="page-header page-header-row">
        <div>
          <h1>Reports</h1>
          <p className="muted">Pick a date to see that day, the month so far and the whole previous month.</p>
        </div>
        <div className="field date-picker">
          <label htmlFor="report-date">Selected date</label>
          <input id="report-date" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading && !data && <p className="muted">Loading reports…</p>}

      {data && (
        <div className={loading ? 'is-loading' : undefined}>
          <div className="reports-grid">
            <ReportCard title="Daily" report={data.daily} showReadings />
            <ReportCard title="Month-to-date" report={data.monthToDate} />
            <ReportCard title="Monthly" report={data.monthly} />
          </div>
          <Suspense fallback={<p className="muted">Loading chart…</p>}>
            <MonthChart trend={data.trend} />
          </Suspense>
        </div>
      )}
    </div>
  );
}
