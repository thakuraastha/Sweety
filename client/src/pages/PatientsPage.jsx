import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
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
      <div className="page-header">
        <h1>My patients</h1>
        <p className="muted">Patients who have shared their glucose reports with you.</p>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <section className="card">
        {loading ? (
          <p className="muted">Loading patients…</p>
        ) : patients.length === 0 ? (
          <EmptyState title="No patients yet.">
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
                      <strong>{patient.name}</strong>
                    </td>
                    <td className="muted">{patient.email}</td>
                    <td>{patient.last_reading_date ? formatDate(patient.last_reading_date) : '—'}</td>
                    <td className="row-actions">
                      <Link to={`/patients/${patient.id}`} className="btn btn-small btn-secondary">
                        View reports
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
