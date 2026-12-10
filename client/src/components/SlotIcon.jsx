import { CoffeeIcon, MoonIcon, PlateIcon, SunriseIcon } from './Icons';

const ICONS = {
  morning_fasting: SunriseIcon,
  after_breakfast: CoffeeIcon,
  after_lunch: PlateIcon,
  after_dinner: MoonIcon,
};

export default function SlotIcon({ slot, size = 16 }) {
  const Icon = ICONS[slot] || PlateIcon;
  return <Icon width={size} height={size} />;
}
