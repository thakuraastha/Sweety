import { lazy, Suspense, useEffect, useState } from 'react';
import ReportCard from './ReportCard';
import PageHeader from './PageHeader';
import Insight from './Insight';
import { SkeletonCard } from './Skeleton';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons';
import { addDays, todayString } from '../utils/dates';

// The chart library is large, so it is only downloaded when a reports page opens.
const MonthChart = lazy(() => import('./MonthChart'));

// Date picker + insight + daily, month-to-date and monthly reports + chart.
// `fetchReport(type, date)` loads one report, so the same view works for a
// patient's own reports and for a doctor looking at a patient's reports.
export default function ReportsView({ eyebrow, title, accent, subtitle, fetchReport, children }) {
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
        <div className="date-stepper">
          <button
            type="button"
            className="icon-btn"
            onClick={() => setDate(addDays(date, -1))}
            aria-label="Previous day"
            disabled={!date}
          >
            <ChevronLeftIcon />
          </button>
          <div className="field">
            <label htmlFor="report-date">Selected date</label>
            <input id="report-date" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setDate(addDays(date, 1))}
            aria-label="Next day"
            disabled={!date || date >= today}
          >
            <ChevronRightIcon />
          </button>
          {date !== today && (
            <button type="button" className="btn btn-secondary" onClick={() => setDate(today)}>
              Today
            </button>
          )}
        </div>
      </PageHeader>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {!data && loading && (
        <div className="reports-grid">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      )}

      {data && <Insight monthToDate={data.monthToDate} monthly={data.monthly} />}

      {data && (
        <div className={`reports-grid ${loading ? 'is-loading' : ''}`}>
          <ReportCard title="Daily" report={data.daily} showReadings />
          <ReportCard title="Month-to-date" report={data.monthToDate} />
          <ReportCard title="Monthly" report={data.monthly} />
        </div>
      )}

      {data && (
        <Suspense fallback={<SkeletonCard height={380} />}>
          <MonthChart trend={data.trend} />
        </Suspense>
      )}

      {children}
    </div>
  );
}
