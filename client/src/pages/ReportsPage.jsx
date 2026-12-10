import ReportsView from '../components/ReportsView';
import { api } from '../api/client';

export default function ReportsPage() {
  return (
    <ReportsView
      title="Reports"
      subtitle="Pick a date to see that day, the month so far and the whole previous month."
      fetchReport={api.getReport}
    />
  );
}
