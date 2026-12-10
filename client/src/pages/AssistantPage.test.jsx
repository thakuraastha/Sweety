import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import AssistantPage from './AssistantPage';
import { api } from '../api/client';

vi.mock('../api/client', async (importOriginal) => ({
  ...(await importOriginal()),
  api: { assistantStatus: vi.fn(), askAssistant: vi.fn() },
}));

beforeEach(() => {
  api.assistantStatus.mockResolvedValue({
    sources: 34,
    organisations: ['CDC', 'WHO'],
    suggestedQuestions: ['What should I do if my sugar is low?'],
    emergencyNumber: '112',
  });
});

function renderPage() {
  render(
    <MemoryRouter>
      <AssistantPage />
    </MemoryRouter>
  );
  return userEvent.setup();
}

test('asks a suggested question and shows the cited answer with its sources', async () => {
  api.askAssistant.mockResolvedValue({
    answer: 'Have 15 grams of fast-acting carbohydrate [1].',
    sources: [{ number: 1, title: 'Treating a low: the 15-15 rule', organisation: 'CDC', url: 'https://www.cdc.gov/x' }],
    mode: 'ai',
    notice: null,
  });
  const user = renderPage();

  await user.click(await screen.findByRole('button', { name: 'What should I do if my sugar is low?' }));

  expect(await screen.findByText(/Have 15 grams of fast-acting carbohydrate/)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Treating a low: the 15-15 rule/ })).toHaveAttribute('href', 'https://www.cdc.gov/x');
  expect(screen.getByText('AI answer from verified sources')).toBeInTheDocument();
  expect(api.askAssistant).toHaveBeenCalledWith('What should I do if my sugar is low?', []);
  expect(screen.getByText(/34 verified articles by CDC, WHO/)).toBeInTheDocument();
});

test('shows the safety notice and sends earlier turns as history', async () => {
  api.askAssistant
    .mockResolvedValueOnce({ answer: 'First answer [1].', sources: [], mode: 'library', notice: null })
    .mockResolvedValueOnce({ answer: 'Second answer.', sources: [], mode: 'library', notice: 'Call your local emergency number (112).' });
  const user = renderPage();
  const box = await screen.findByLabelText('Your question');

  await user.type(box, 'first question{Enter}');
  await screen.findByText(/First answer/);
  await user.type(box, 'my sugar is 40{Enter}');

  expect(await screen.findByRole('alert')).toHaveTextContent('Call your local emergency number (112).');
  expect(api.askAssistant).toHaveBeenLastCalledWith('my sugar is 40', [
    { role: 'user', content: 'first question' },
    { role: 'assistant', content: 'First answer [1].' },
  ]);
});

test('keeps the question in the box if sending fails', async () => {
  api.askAssistant.mockRejectedValue(new Error('You are sending messages too quickly. Please wait a minute.'));
  const user = renderPage();
  const box = await screen.findByLabelText('Your question');

  await user.type(box, 'how much sleep{Enter}');

  expect(await screen.findByText(/sending messages too quickly/)).toBeInTheDocument();
  expect(box).toHaveValue('how much sleep');
});
