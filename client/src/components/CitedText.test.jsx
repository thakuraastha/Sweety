import { render, screen } from '@testing-library/react';
import CitedText from './CitedText';

const sources = [{ number: 1, title: 'Treating a low', organisation: 'CDC', url: 'https://www.cdc.gov/x' }];

test('turns [1] into a link to the source and "- " lines into a list', () => {
  render(<CitedText text={'Here is what to do:\n- Have 15 grams of carbohydrate [1]\n- Check again [7]'} sources={sources} />);

  const link = screen.getByRole('link', { name: '1' });
  expect(link).toHaveAttribute('href', 'https://www.cdc.gov/x');
  expect(screen.getAllByRole('listitem')).toHaveLength(2);
  expect(screen.queryByText('[7]')).not.toBeInTheDocument(); // unknown sources are dropped
});
