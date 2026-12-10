import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TodaySummary from './TodaySummary';

const readings = [{ id: 1, date: '2026-10-15', slot: 'morning_fasting', value: 101 }];

test('shows logged slots, lets the user add a missing one, and shows the latest reminder', async () => {
  const onAddSlot = vi.fn();
  render(
    <TodaySummary
      date="2026-10-15"
      readings={readings}
      onAddSlot={onAddSlot}
      reminder={{ date: '2026-10-14', readings_count: 3, missing_slots: ['after_dinner'] }}
    />
  );

  expect(screen.getByText('101')).toBeInTheDocument();
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  expect(screen.getByText(/Reminder · 14 Oct 2026/)).toBeInTheDocument();
  expect(screen.getByText(/Missing: After dinner/)).toBeInTheDocument();

  await userEvent.setup().click(screen.getByRole('button', { name: 'Add After lunch reading for today' }));
  expect(onAddSlot).toHaveBeenCalledWith('after_lunch');
});
