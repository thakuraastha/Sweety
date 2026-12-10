import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReportsView from '../components/ReportsView';
import EmptyState from '../components/EmptyState';
import InsightsPanel from '../components/InsightsPanel';
import { ArrowLeftIcon } from '../components/Icons';
import { api } from '../api/client';

// Doctor page: one patient's reports (read only).
export default function PatientReportsPage() {
  const { patientId } = useParams();
  const [patient, setPatient] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setPatient(null);
    setError('');
    api
      .getPatient(patientId)
      .then((result) => setPatient(result.patient))
      .catch((err) => setError(err.message));
  }, [patientId]);

  const fetchReport = useCallback((type, date) => api.getPatientReport(patientId, type, date), [patientId]);
  const loadInsights = useCallback(() => api.getPatientInsights(patientId), [patientId]);

  return (
    <>
      <Link to="/patients" className="back-link">
        <ArrowLeftIcon /> All patients
      </Link>
      {error ? (
        <section className="card">
          <EmptyState title={error}>This patient may have stopped sharing their reports with you.</EmptyState>
        </section>
      ) : !patient ? (
        <p className="muted">Loading…</p>
      ) : (
        <ReportsView
          eyebrow="Patient reports"
          title={patient.name}
          subtitle={`${patient.email} · read-only view`}
          fetchReport={fetchReport}
        >
          <InsightsPanel loadInsights={loadInsights} askLink={false} />
        </ReportsView>
      )}
    </>
  );
}
