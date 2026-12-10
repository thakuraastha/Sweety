import { lazy, Suspense, useEffect, useState } from 'react';
import ReportCard from './ReportCard';
import PageHeader from './PageHeader';
import { todayString } from '../utils/dates';

// The chart library is large, so it is only downloaded when a reports page opens.
const MonthChart = lazy(() => import('./MonthChart'));

// Date picker + daily, month-to-date and monthly reports + chart.
// `fetchReport(type, date)` loads one report, so the same view works for a
// patient's own reports and for a doctor looking at a patient's reports.
export default function ReportsView({ eyebrow, title, accent, subtitle, fetchReport }) {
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
          fetchReport('daily', date),
          fetchReport('month-to-date', date),
          fetchReport('monthly', date),
          fetchReport('trend', date),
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
  }, [date, fetchReport]);

  return (
    <div className="page">
      <PageHeader eyebrow={eyebrow} title={title} accent={accent} subtitle={subtitle}>
        <div className="field date-picker">
          <label htmlFor="report-date">Selected date</label>
          <input id="report-date" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </PageHeader>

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
