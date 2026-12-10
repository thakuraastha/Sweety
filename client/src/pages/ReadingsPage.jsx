import { useCallback, useEffect, useState } from 'react';
import ReadingForm from '../components/ReadingForm';
import TodaySummary from '../components/TodaySummary';
import Logbook from '../components/Logbook';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import Toast from '../components/Toast';
import ImmediateHelp from '../components/ImmediateHelp';
import Skeleton from '../components/Skeleton';
import { DropIcon } from '../components/Icons';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { greeting, todayString } from '../utils/dates';

const DAYS_PER_PAGE = 7;

export default function ReadingsPage() {
  const { user } = useAuth();
  const today = todayString();

  const [days, setDays] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [todayReadings, setTodayReadings] = useState([]);
  const [reminder, setReminder] = useState(null);

  const [editing, setEditing] = useState(null);
  const [prefill, setPrefill] = useState(null);
  const [formDate, setFormDate] = useState(today);
  const [takenForFormDate, setTakenForFormDate] = useState([]);
  const [toast, setToast] = useState(null);
  const [help, setHelp] = useState(null); // shown after saving a risky reading

  // Logbook page + today's readings
  const loadReadings = useCallback(async () => {
    setLoadError('');
    try {
      const [result, daily, reminders] = await Promise.all([
        api.listDays({ page, limit: DAYS_PER_PAGE }),
        api.getReport('daily', today),
        api.listReminders().catch(() => ({ reminders: [] })),
      ]);
      setReminder(reminders.reminders[0] ?? null);
      // If the last day on the last page was removed, step back a page.
      if (result.data.length === 0 && page > 1) {
        setPage(page - 1);
        return;
      }
      setDays(result.data);
      setPagination(result.pagination);
      setTodayReadings(daily.readings);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, today]);

  // Readings already saved for the date chosen in the form (to show used slots)
  const loadTaken = useCallback(async (date) => {
    if (!date) return setTakenForFormDate([]);
    try {
      const daily = await api.getReport('daily', date);
      setTakenForFormDate(daily.readings);
    } catch {
      setTakenForFormDate([]);
    }
    return undefined;
  }, []);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

  useEffect(() => {
    loadTaken(formDate);
  }, [formDate, loadTaken]);

  const refresh = useCallback(async () => {
    await Promise.all([loadReadings(), loadTaken(formDate)]);
  }, [loadReadings, loadTaken, formDate]);

  async function handleSave(values) {
    let result;
    if (editing) {
      result = await api.updateReading(editing.id, values);
      setEditing(null);
      setToast({ message: 'Reading updated' });
    } else {
      result = await api.createReading(values);
      setToast({ message: 'Reading added' });
    }
    if (result.alerts?.length) setHelp(result);
    await refresh();
  }

  async function handleDelete(reading) {
    try {
      await api.deleteReading(reading.id);
      setEditing(null);
      setToast({
        message: 'Reading deleted',
        action: {
          label: 'Undo',
          onClick: async () => {
            await api.createReading({ date: reading.date, slot: reading.slot, value: reading.value });
            await refresh();
          },
        },
      });
      await refresh();
    } catch (err) {
      setLoadError(err.message);
    }
  }

  function startEdit(reading) {
    setPrefill(null);
    setEditing(reading);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startAdd(date, slot) {
    setEditing(null);
    setPrefill({ date, slot });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const closeToast = useCallback(() => setToast(null), []);
  const firstName = user?.name?.split(' ')[0];

  return (
    <div className="page">
      <PageHeader
        eyebrow="Glucose log"
        title={`${greeting()},`}
        accent={firstName}
        subtitle="Record up to 4 readings a day – one for each time slot."
      />

      <div className="grid-2">
        <ReadingForm
          reading={editing}
          prefill={prefill}
          taken={takenForFormDate}
          onDateChange={setFormDate}
          onSubmit={handleSave}
          onCancel={() => setEditing(null)}
          onDelete={handleDelete}
          today={today}
        />
        <TodaySummary
          date={today}
          readings={todayReadings}
          reminder={reminder}
          onAddSlot={(slot) => startAdd(today, slot)}
        />
      </div>

      <section className="card">
        <header className="card-header">
          <div>
            <span className="eyebrow">Logbook</span>
            <h2>Readings by day</h2>
          </div>
          <span className="muted small">Click a value to edit it, or an empty cell to add one.</span>
        </header>

        {loadError && (
          <div className="alert alert-error" role="alert">
            {loadError}
          </div>
        )}

        {loading ? (
          <div aria-label="Loading readings">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} height={46} style={{ marginBottom: 10 }} />
            ))}
          </div>
        ) : days.length === 0 ? (
          <EmptyState title="No readings yet." icon={<DropIcon width={24} height={24} />}>
            Add your first reading using the form above.
          </EmptyState>
        ) : (
          <>
            <Logbook days={days} onEdit={startEdit} onAdd={startAdd} selectedId={editing?.id} />
            <Pagination {...pagination} unit="days" onChange={setPage} />
          </>
        )}
      </section>

      <Toast toast={toast} onClose={closeToast} />
      {help && <ImmediateHelp result={help} onClose={() => setHelp(null)} />}
    </div>
  );
}
