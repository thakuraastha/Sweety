import { useCallback, useEffect, useState } from 'react';
import ReadingForm from '../components/ReadingForm';
import ReadingsTable from '../components/ReadingsTable';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import TodaySummary from '../components/TodaySummary';
import { DropIcon } from '../components/Icons';
import { api } from '../api/client';
import { formatDate, todayString } from '../utils/dates';
import { slotLabel } from '../utils/slots';

const PAGE_SIZE = 10;

export default function ReadingsPage() {
  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');
  const [today, setToday] = useState({ date: todayString(), readings: [] });

  const loadReadings = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const date = todayString();
      const [result, daily] = await Promise.all([
        api.listReadings({ page, limit: PAGE_SIZE }),
        api.getReport('daily', date),
      ]);
      setToday({ date, readings: daily.readings });
      // If we deleted the last reading on the last page, step back a page.
      if (result.data.length === 0 && page > 1) {
        setPage(page - 1);
        return;
      }
      setReadings(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

  // Hide the success message after a few seconds
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(''), 3000);
    return () => clearTimeout(timer);
  }, [message]);

  async function handleSave(values) {
    if (editing) {
      await api.updateReading(editing.id, values);
      setEditing(null);
      setMessage('Reading updated.');
    } else {
      await api.createReading(values);
      setMessage('Reading added.');
    }
    await loadReadings();
  }

  async function handleDelete(reading) {
    const ok = window.confirm(
      `Delete the ${slotLabel(reading.slot)} reading of ${reading.value} mg/dl on ${formatDate(reading.date)}?`
    );
    if (!ok) return;
    try {
      await api.deleteReading(reading.id);
      if (editing?.id === reading.id) setEditing(null);
      setMessage('Reading deleted.');
      await loadReadings();
    } catch (err) {
      setLoadError(err.message);
    }
  }

  function handleEdit(reading) {
    setEditing(reading);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Glucose log"
        title="My"
        accent="readings"
        subtitle="Record up to 4 readings a day – one for each time slot."
      />

      <TodaySummary date={today.date} readings={today.readings} />

      <ReadingForm reading={editing} onSubmit={handleSave} onCancel={() => setEditing(null)} />

      {message && (
        <div className="alert alert-success toast" role="status">
          {message}
        </div>
      )}

      <section className="card">
        <header className="card-header">
          <div>
            <span className="eyebrow">History</span>
            <h2>All readings</h2>
          </div>
        </header>
        {loadError && (
          <div className="alert alert-error" role="alert">
            {loadError}
          </div>
        )}
        {loading && readings.length === 0 ? (
          <p className="muted">Loading readings…</p>
        ) : readings.length === 0 ? (
          <EmptyState title="No readings yet." icon={<DropIcon width={24} height={24} />}>Add your first reading using the form above.</EmptyState>
        ) : (
          <>
            <ReadingsTable readings={readings} onEdit={handleEdit} onDelete={handleDelete} editingId={editing?.id} />
            <Pagination {...pagination} onChange={setPage} />
          </>
        )}
      </section>
    </div>
  );
}
