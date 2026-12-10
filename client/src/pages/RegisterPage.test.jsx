import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import RegisterPage from './RegisterPage';
import { useAuth } from '../context/AuthContext';

vi.mock('../context/AuthContext', async (importOriginal) => ({
  ...(await importOriginal()),
  useAuth: vi.fn(),
}));

test('signs up as a doctor when the Doctor option is chosen', async () => {
  const register = vi.fn().mockResolvedValue(undefined);
  useAuth.mockReturnValue({ isLoggedIn: false, register });
  const user = userEvent.setup();

  render(
    <MemoryRouter>
      <RegisterPage />
    </MemoryRouter>
  );

  expect(screen.getByRole('radio', { name: /^patient/i })).toBeChecked();

  await user.click(screen.getByRole('radio', { name: /^doctor/i }));
  await user.type(screen.getByLabelText('Name'), 'Dr. Meera Rao');
  await user.type(screen.getByLabelText('Email'), 'meera@clinic.com');
  await user.type(screen.getByLabelText('Password'), 'secret123');
  await user.click(screen.getByRole('button', { name: 'Sign up' }));

  expect(register).toHaveBeenCalledWith({
    name: 'Dr. Meera Rao',
    email: 'meera@clinic.com',
    password: 'secret123',
    role: 'doctor',
  });
});
