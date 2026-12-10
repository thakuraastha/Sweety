import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ReadingsPage from './pages/ReadingsPage';
import ReportsPage from './pages/ReportsPage';
import DoctorsPage from './pages/DoctorsPage';
import PatientsPage from './pages/PatientsPage';
import PatientReportsPage from './pages/PatientReportsPage';
import AssistantPage from './pages/AssistantPage';
import AlertsPage from './pages/AlertsPage';

export default function App() {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="container">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route element={<ProtectedRoute role="patient" />}>
            <Route path="/" element={<ReadingsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/doctors" element={<DoctorsPage />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route path="/assistant" element={<AssistantPage />} />
          </Route>

          <Route element={<ProtectedRoute role="doctor" />}>
            <Route path="/alerts" element={<AlertsPage />} />
            <Route path="/patients" element={<PatientsPage />} />
            <Route path="/patients/:patientId" element={<PatientReportsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
