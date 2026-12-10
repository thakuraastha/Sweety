import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import ImmediateHelp from './ImmediateHelp';

const result = {
  alerts: [{ type: 'very_low', severity: 'urgent', title: 'Very low glucose', message: '48 mg/dl is below 54 mg/dl.' }],
  help: [{ id: 'low', title: 'Treat it now: the 15-15 rule', text: '1. Have 15 grams…', organisation: 'CDC', url: 'https://www.cdc.gov/x' }],
  doctorsNotified: 1,
};

function renderHelp(props = {}) {
  const onClose = vi.fn();
  render(
    <MemoryRouter>
      <ImmediateHelp result={{ ...result, ...props }} onClose={onClose} />
    </MemoryRouter>
  );
  return { onClose, user: userEvent.setup() };
}

test('shows what to do now, the source, and that the doctor was notified', async () => {
  const { onClose, user } = renderHelp();

  expect(screen.getByRole('dialog', { name: 'Very low glucose' })).toBeInTheDocument();
  expect(screen.getByText('Act now')).toBeInTheDocument();
  expect(screen.getByText('Treat it now: the 15-15 rule')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Source: CDC/ })).toHaveAttribute('href', 'https://www.cdc.gov/x');
  expect(screen.getByText('Your doctor has been notified.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Got it' })).toHaveFocus();

  await user.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalled();
});

test('suggests adding a doctor when none is linked', () => {
  renderHelp({ doctorsNotified: 0 });
  expect(screen.getByText(/No doctor is linked to your account yet/)).toBeInTheDocument();
});
