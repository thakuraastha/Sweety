import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import { useAuth } from '../context/AuthContext';

vi.mock('../context/AuthContext', async (importOriginal) => ({
  ...(await importOriginal()),
  useAuth: vi.fn(),
}));

function renderAt(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<p>Login page</p>} />
        <Route element={<ProtectedRoute role="patient" />}>
          <Route path="/" element={<p>Readings page</p>} />
        </Route>
        <Route element={<ProtectedRoute role="doctor" />}>
          <Route path="/patients" element={<p>Patients page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('ProtectedRoute', () => {
  test('sends logged out users to the login page', () => {
    useAuth.mockReturnValue({ isLoggedIn: false });
    renderAt('/');
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  test('lets a patient see patient pages', () => {
    useAuth.mockReturnValue({ isLoggedIn: true, role: 'patient' });
    renderAt('/');
    expect(screen.getByText('Readings page')).toBeInTheDocument();
  });

  test('sends a doctor from a patient page to their patients list', () => {
    useAuth.mockReturnValue({ isLoggedIn: true, role: 'doctor' });
    renderAt('/');
    expect(screen.getByText('Patients page')).toBeInTheDocument();
  });

  test('sends a patient away from doctor pages', () => {
    useAuth.mockReturnValue({ isLoggedIn: true, role: 'patient' });
    renderAt('/patients');
    expect(screen.getByText('Readings page')).toBeInTheDocument();
  });
});
