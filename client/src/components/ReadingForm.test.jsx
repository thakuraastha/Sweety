import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReadingForm from './ReadingForm';
import { ApiError } from '../api/client';

const TODAY = '2026-10-15';

function renderForm(props = {}) {
  const onSubmit = props.onSubmit ?? vi.fn().mockResolvedValue(undefined);
  render(<ReadingForm today={TODAY} onSubmit={onSubmit} onCancel={vi.fn()} {...props} />);
  return { onSubmit, user: userEvent.setup() };
}

async function fillForm(user, { slot = 'after_lunch', value = '120' } = {}) {
  if (slot) await user.selectOptions(screen.getByLabelText('Time slot'), slot);
  if (value) await user.type(screen.getByLabelText('Value (mg/dl)'), value);
}

describe('ReadingForm', () => {
  test('shows required field errors and does not submit an empty form', async () => {
    const { onSubmit, user } = renderForm();

    await user.click(screen.getByRole('button', { name: 'Add reading' }));

    expect(screen.getByText('Please enter a glucose value.')).toBeInTheDocument();
    expect(screen.getByText('Please select a time slot.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test.each([
    ['601', 'Value must be between 40 and 600 mg/dl.'],
    ['39', 'Value must be between 40 and 600 mg/dl.'],
    ['120.5', 'Value must be a whole number.'],
  ])('value %s shows "%s"', async (value, message) => {
    const { onSubmit, user } = renderForm();

    await fillForm(user, { value });
    await user.click(screen.getByRole('button', { name: 'Add reading' }));

    expect(screen.getByText(message)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('rejects a date in the future', async () => {
    const { onSubmit, user } = renderForm();

    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-10-16' } });
    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Add reading' }));

    expect(screen.getByText('Date cannot be in the future.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('submits a valid reading with a numeric value and clears the value field', async () => {
    const { onSubmit, user } = renderForm();

    await fillForm(user, { slot: 'morning_fasting', value: '96' });
    await user.click(screen.getByRole('button', { name: 'Add reading' }));

    expect(onSubmit).toHaveBeenCalledWith({ date: TODAY, slot: 'morning_fasting', value: 96 });
    await waitFor(() => expect(screen.getByLabelText('Value (mg/dl)')).toHaveValue(null));
  });

  test('shows a duplicate slot error from the server under the slot field', async () => {
    const message = 'You already have an After lunch reading for this date.';
    const onSubmit = vi.fn().mockRejectedValue(new ApiError(409, message, { slot: message }));
    const { user } = renderForm({ onSubmit });

    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Add reading' }));

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByLabelText('Time slot')).toHaveAttribute('aria-invalid', 'true');
  });

  test('shows the 4-readings-per-day error from the server', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new ApiError(409, 'You can add only 4 readings per day.'));
    const { user } = renderForm({ onSubmit });

    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Add reading' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('You can add only 4 readings per day.');
  });

  test('is pre-filled when editing a reading', () => {
    renderForm({ reading: { id: 7, date: '2026-10-14', slot: 'after_dinner', value: 165 } });

    expect(screen.getByRole('heading', { name: 'Edit reading' })).toBeInTheDocument();
    expect(screen.getByLabelText('Date')).toHaveValue('2026-10-14');
    expect(screen.getByLabelText('Time slot')).toHaveValue('after_dinner');
    expect(screen.getByLabelText('Value (mg/dl)')).toHaveValue(165);
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });
});
