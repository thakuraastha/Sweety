import ReportsView from '../components/ReportsView';
import InsightsPanel from '../components/InsightsPanel';
import { api } from '../api/client';

const loadInsights = () => api.getInsights();
const loadNote = () => api.getCoachNote();

export default function ReportsPage() {
  return (
    <ReportsView
      eyebrow="Insights"
      title="Your"
      accent="reports"
      subtitle="Pick a date to see that day, the month so far and the whole previous month."
      fetchReport={api.getReport}
    >
      <InsightsPanel loadInsights={loadInsights} loadNote={loadNote} />
    </ReportsView>
  );
}
