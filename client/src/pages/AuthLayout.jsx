// Login and sign up: introduction + a small illustrative preview on the left, the form on the right.

// Sample numbers for the preview card only (not real data).
const PREVIEW_POINTS = [128, 142, 118, 151, 133, 124, 139, 116, 127, 121];

function Sparkline() {
  const width = 400;
  const height = 56;
  const min = 100;
  const max = 160;
  const step = width / (PREVIEW_POINTS.length - 1);
  const points = PREVIEW_POINTS.map((v, i) => [i * step, height - ((v - min) / (max - min)) * height]);
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

  return (
    <svg className="preview-spark" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="spark-stroke" x1="0" x2="1">
          <stop offset="0" stopColor="#8ccaf0" />
          <stop offset="1" stopColor="#5fd3c8" />
        </linearGradient>
        <linearGradient id="spark-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#5fd3c8" stopOpacity="0.25" />
          <stop offset="1" stopColor="#5fd3c8" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${width},${height} L0,${height} Z`} fill="url(#spark-fill)" />
      <path d={line} fill="none" stroke="url(#spark-stroke)" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <section className="hero">
        <span className="eyebrow">Blood glucose tracker</span>
        <h1 className="hero-title">
          Every reading, <em>understood.</em>
        </h1>
        <p className="hero-text">
          Log four readings a day in seconds, see what your numbers mean at a glance, and share read-only reports with
          your doctor.
        </p>

        <div className="card preview" aria-hidden="true">
          <div className="preview-top">
            <span>Month-to-date · sample</span>
            <span className="badge badge-normal">On track</span>
          </div>
          <div className="preview-value">
            <strong>129.9</strong>
            <span className="muted">mg/dl average</span>
          </div>
          <Sparkline />
          <div className="preview-chips">
            <span className="badge badge-normal">78% in range</span>
            <span className="badge badge-neutral">4 of 4 today</span>
            <span className="badge badge-low">2 lows this month</span>
          </div>
        </div>
      </section>

      <div className="card auth-card">
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
        {children}
      </div>
    </div>
  );
}
