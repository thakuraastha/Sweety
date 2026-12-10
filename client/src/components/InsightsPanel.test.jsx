import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import InsightsPanel from './InsightsPanel';

const insights = {
  range: { label: '1 Oct 2026 – 30 Oct 2026' },
  summary: 'In the last 30 days: 80 readings.',
  findings: [
    {
      id: 'after_meal_highs',
      level: 'warning',
      title: 'Readings after lunch are often high',
      detail: 'After lunch: average 210.',
      suggestions: [{ text: 'Use the Diabetes Plate Method.', source: 1 }],
    },
  ],
  sources: [{ number: 1, title: 'The Diabetes Plate Method', organisation: 'American Diabetes Association', url: 'https://diabetesfoodhub.org/x' }],
};

test('shows findings, suggestions with source links, and the AI note', async () => {
  render(
    <MemoryRouter>
      <InsightsPanel
        loadInsights={() => Promise.resolve(insights)}
        loadNote={() => Promise.resolve({ note: 'You are doing well.', mode: 'ai' })}
      />
    </MemoryRouter>
  );

  expect(await screen.findByRole('heading', { name: 'Readings after lunch are often high' })).toBeInTheDocument();
  expect(screen.getByText('Needs attention')).toBeInTheDocument();
  expect(screen.getByText(/Use the Diabetes Plate Method/)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /The Diabetes Plate Method/ })).toHaveAttribute('href', 'https://diabetesfoodhub.org/x');
  expect(await screen.findByText('You are doing well.')).toBeInTheDocument();
  expect(screen.getByText('Written by AI from the findings below')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Ask the assistant/ })).toHaveAttribute('href', '/assistant');
});
