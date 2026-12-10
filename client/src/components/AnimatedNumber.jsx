import useCountUp from '../hooks/useCountUp';

export default function AnimatedNumber({ value, decimals = 0 }) {
  const current = useCountUp(value);
  return <>{current.toFixed(decimals)}</>;
}
