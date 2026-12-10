import { patientStatus } from './PatientsPage';

const patient = (overrides) => ({ recent_count: 10, recent_in_range: 8, recent_average: 140, ...overrides });

test('flags patients for the doctor based on the last 30 days', () => {
  expect(patientStatus(patient()).label).toBe('On track');
  expect(patientStatus(patient({ recent_in_range: 6 })).label).toBe('Watch');
  expect(patientStatus(patient({ recent_in_range: 4 })).label).toBe('Needs attention');
  expect(patientStatus(patient({ recent_average: 195 })).label).toBe('Needs attention');
  expect(patientStatus(patient({ recent_very_lows: 1 })).label).toBe('Needs attention');
  expect(patientStatus(patient({ recent_count: 0, recent_in_range: 0, recent_average: null })).label).toBe(
    'No recent data'
  );
});
