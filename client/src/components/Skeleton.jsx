// Grey shimmering placeholder shown while data loads.
export default function Skeleton({ width = '100%', height = 16, style }) {
  return <span className="skeleton" style={{ width, height, ...style }} aria-hidden="true" />;
}

export function SkeletonCard({ lines = 3, height = 220 }) {
  return (
    <div className="card" style={{ minHeight: height }} aria-hidden="true">
      <Skeleton width="40%" height={14} />
      <Skeleton width="55%" height={44} style={{ margin: '1.25rem 0' }} />
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} width={`${90 - i * 15}%`} height={12} style={{ marginTop: 10 }} />
      ))}
    </div>
  );
}
