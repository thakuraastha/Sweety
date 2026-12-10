import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import Avatar from '../components/Avatar';
import { SkeletonCard } from '../components/Skeleton';
import { ArrowRightIcon, UsersIcon } from '../components/Icons';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/dates';

// Simple triage so the doctor sees who to look at first.
export function patientStatus(patient) {
  if (patient.recent_count === 0) return { label: 'No recent data', className: 'badge-neutral' };
  const inRange = Math.round((patient.recent_in_range / patient.recent_count) * 100);
  // Any level 2 low (below 54 mg/dl), poor time in range or a high average needs a look
  if (patient.recent_very_lows > 0 || inRange < 50 || patient.recent_average > 180) {
    return { label: 'Needs attention', className: 'badge-high', inRange };
  }
  if (inRange < 70) return { label: 'Watch', className: 'badge-low', inRange };
  return { label: 'On track', className: 'badge-normal', inRange };
}

function PatientCard({ patient }) {
  const status = patientStatus(patient);
  return (
    <Link to={`/patients/${patient.id}`} className="card patient-card">
      <div className="patient-card-top">
        <div className="person">
          <Avatar name={patient.name} />
          <div className="person-text">
            <strong>{patient.name}</strong>
            <span>{patient.email}</span>
          </div>
        </div>
        <div className="patient-badges">
          {patient.unread_alerts > 0 && (
            <span className="badge badge-high">
              {patient.unread_alerts} alert{patient.unread_alerts > 1 ? 's' : ''}
            </span>
          )}
          <span className={`badge ${status.className}`}>{status.label}</span>
        </div>
      </div>

      <div className="stats-row patient-stats">
        <div className="stat">
          <span className="stat-label">30-day avg</span>
          <span className="stat-value">
            {patient.recent_average ?? '—'}
            {patient.recent_average !== null && <small>mg/dl</small>}
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">In range</span>
          <span className="stat-value">{status.inRange !== undefined ? `${status.inRange}%` : '—'}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Readings</span>
          <span className="stat-value">{patient.recent_count}</span>
        </div>
      </div>

      <div className="patient-card-foot">
        <span>Last reading {patient.last_reading_date ? formatDate(patient.last_reading_date) : '—'}</span>
        <span>
          View reports <ArrowRightIcon />
        </span>
      </div>
    </Link>
  );
}

// Doctor page: patients who shared their reports with me.
export default function PatientsPage() {
  const { user } = useAuth();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .listPatients()
      .then((result) => setPatients(result.patients))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const needAttention = patients.filter((p) => patientStatus(p).label === 'Needs attention').length;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Doctor dashboard"
        title="My"
        accent="patients"
        subtitle={
          loading || patients.length === 0
            ? 'Patients who have shared their glucose reports with you.'
            : `${patients.length} ${patients.length === 1 ? 'patient' : 'patients'} · ${needAttention} need${
                needAttention === 1 ? 's' : ''
              } attention · stats cover the last 30 days.`
        }
      />

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="patient-grid">
          <SkeletonCard height={200} />
          <SkeletonCard height={200} />
        </div>
      ) : patients.length === 0 ? (
        <section className="card">
          <EmptyState title="No patients yet." icon={<UsersIcon width={24} height={24} />}>
            Ask your patients to add you under “My doctors” using your email: <strong>{user?.email}</strong>
          </EmptyState>
        </section>
      ) : (
        <div className="patient-grid">
          {patients.map((patient) => (
            <PatientCard key={patient.id} patient={patient} />
          ))}
        </div>
      )}
    </div>
  );
}
