import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import Avatar from '../components/Avatar';
import { ArrowRightIcon, UsersIcon } from '../components/Icons';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/dates';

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

  return (
    <div className="page">
      <PageHeader
        eyebrow="Doctor dashboard"
        title="My"
        accent="patients"
        subtitle="Patients who have shared their glucose reports with you."
      />

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <section className="card">
        <header className="card-header">
          <div>
            <span className="eyebrow">Shared with you</span>
            <h2>{patients.length === 1 ? '1 patient' : `${patients.length} patients`}</h2>
          </div>
        </header>
        {loading ? (
          <p className="muted">Loading patients…</p>
        ) : patients.length === 0 ? (
          <EmptyState title="No patients yet." icon={<UsersIcon width={24} height={24} />}>
            Ask your patients to add you under “My doctors” using your email: <strong>{user?.email}</strong>
          </EmptyState>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Email</th>
                  <th>Last reading</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {patients.map((patient) => (
                  <tr key={patient.id}>
                    <td>
                      <div className="person">
                        <Avatar name={patient.name} />
                        <div className="person-text">
                          <strong>{patient.name}</strong>
                        </div>
                      </div>
                    </td>
                    <td className="muted">{patient.email}</td>
                    <td>{patient.last_reading_date ? formatDate(patient.last_reading_date) : '—'}</td>
                    <td className="row-actions">
                      <Link to={`/patients/${patient.id}`} className="btn btn-small btn-secondary">
                        View reports <ArrowRightIcon />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
