import ReportsView from '../components/ReportsView';
import { api } from '../api/client';

export default function ReportsPage() {
  return (
    <ReportsView
      eyebrow="Insights"
      title="Your"
      accent="reports"
      subtitle="Pick a date to see that day, the month so far and the whole previous month."
      fetchReport={api.getReport}
    />
  );
}
