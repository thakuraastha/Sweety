import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import Avatar from '../components/Avatar';
import Skeleton from '../components/Skeleton';
import { AlertIcon, CheckIcon } from '../components/Icons';
import { api } from '../api/client';
import { formatDate } from '../utils/dates';
import { slotLabel } from '../utils/slots';

function timeAgo(iso) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

// Doctor: alerts about patients' risky readings.
export default function AlertsPage() {
  const [alerts, setAlerts] = useState(null);
  const [unreadOnly, setUnreadOnly] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const result = await api.listAlerts({ unread: unreadOnly });
      setAlerts(result.alerts);
      window.dispatchEvent(new CustomEvent('sweety:alerts', { detail: result.unread }));
    } catch (err) {
      setError(err.message);
    }
  }, [unreadOnly]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, [load]);

  async function markRead(id) {
    await api.markAlertRead(id);
    load();
  }

  async function markAll() {
    await api.markAllAlertsRead();
    load();
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Doctor dashboard"
        title="Patient"
        accent="alerts"
        subtitle="Raised automatically when a patient logs a risky reading or a risky pattern. You also get them by email."
      >
        <div className="segmented" role="group" aria-label="Which alerts">
          <button type="button" aria-pressed={unreadOnly} onClick={() => setUnreadOnly(true)}>
            Unread
          </button>
          <button type="button" aria-pressed={!unreadOnly} onClick={() => setUnreadOnly(false)}>
            All
          </button>
        </div>
      </PageHeader>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <section className="card">
        <header className="card-header">
          <div>
            <span className="eyebrow">{unreadOnly ? 'Unread' : 'All alerts'}</span>
            <h2>{alerts ? `${alerts.length} alert${alerts.length === 1 ? '' : 's'}` : 'Alerts'}</h2>
          </div>
          {unreadOnly && alerts?.length > 0 && (
            <button type="button" className="btn btn-secondary btn-small" onClick={markAll}>
              <CheckIcon width={15} height={15} /> Mark all as read
            </button>
          )}
        </header>

        {!alerts ? (
          <>
            <Skeleton height={60} />
            <Skeleton height={60} style={{ marginTop: 10 }} />
          </>
        ) : alerts.length === 0 ? (
          <EmptyState title={unreadOnly ? 'No unread alerts.' : 'No alerts yet.'} icon={<CheckIcon width={24} height={24} />}>
            You'll see an alert here as soon as a patient logs a risky reading.
          </EmptyState>
        ) : (
          <ul className="alert-list">
            {alerts.map((alert) => (
              <li key={alert.id} className={`alert-item alert-${alert.severity} ${alert.read ? 'is-read' : ''}`}>
                <span className="alert-item-icon">
                  <AlertIcon width={18} height={18} />
                </span>
                <div className="alert-item-main">
                  <div className="alert-item-top">
                    <Avatar name={alert.patient_name} />
                    <div>
                      <strong>{alert.patient_name}</strong>
                      <span className="muted small">
                        {' '}
                        · {formatDate(alert.reading_date)}
                        {alert.slot ? ` · ${slotLabel(alert.slot)}` : ''} · {timeAgo(alert.created_at)}
                      </span>
                      <p>
                        <span className={`badge ${alert.severity === 'urgent' ? 'badge-high' : 'badge-low'}`}>
                          {alert.severity === 'urgent' ? 'Urgent' : 'Warning'}
                        </span>{' '}
                        <strong>{alert.title}.</strong> {alert.message}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="alert-item-actions">
                  <Link to={`/patients/${alert.patient_id}`} className="btn btn-secondary btn-small">
                    View patient
                  </Link>
                  {!alert.read && (
                    <button type="button" className="btn btn-ghost btn-small" onClick={() => markRead(alert.id)}>
                      Mark read
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
