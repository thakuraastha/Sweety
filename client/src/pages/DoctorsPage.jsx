import { useEffect, useState } from 'react';
import FormField from '../components/FormField';
import EmptyState from '../components/EmptyState';
import { api } from '../api/client';

// Patient page: choose which doctors can see my reports.
export default function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function loadDoctors() {
    try {
      const result = await api.listDoctors();
      setDoctors(result.doctors);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDoctors();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    if (!email.trim()) {
      setEmailError("Please enter your doctor's email.");
      return;
    }

    setSubmitting(true);
    try {
      const { doctor } = await api.addDoctor(email);
      setEmail('');
      setMessage(`${doctor.name} can now see your reports.`);
      await loadDoctors();
    } catch (err) {
      setEmailError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemove(doctor) {
    if (!window.confirm(`Stop sharing your reports with ${doctor.name}?`)) return;
    setError('');
    setMessage('');
    try {
      await api.removeDoctor(doctor.id);
      setMessage(`${doctor.name} can no longer see your reports.`);
      await loadDoctors();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>My doctors</h1>
        <p className="muted">Doctors you add here can view your reports. They cannot change your readings.</p>
      </div>

      <form className="card" onSubmit={handleSubmit} noValidate aria-label="Add a doctor">
        <h2>Add a doctor</h2>
        <p className="muted small">Your doctor needs a Sweety doctor account. Enter the email they signed up with.</p>
        <div className="inline-form">
          <FormField id="doctor-email" label="Doctor's email" error={emailError}>
            <input
              id="doctor-email"
              type="email"
              placeholder="doctor@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setEmailError('');
              }}
              aria-invalid={Boolean(emailError)}
            />
          </FormField>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Adding…' : 'Share my reports'}
          </button>
        </div>
      </form>

      {message && (
        <div className="alert alert-success" role="status">
          {message}
        </div>
      )}
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <section className="card">
        <h2>Doctors with access</h2>
        {loading ? (
          <p className="muted">Loading…</p>
        ) : doctors.length === 0 ? (
          <EmptyState title="You haven't shared your reports with a doctor yet." />
        ) : (
          <ul className="people-list">
            {doctors.map((doctor) => (
              <li key={doctor.id}>
                <div>
                  <strong>{doctor.name}</strong>
                  <span className="muted small">{doctor.email}</span>
                </div>
                <button type="button" className="btn btn-small btn-danger" onClick={() => handleRemove(doctor)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
