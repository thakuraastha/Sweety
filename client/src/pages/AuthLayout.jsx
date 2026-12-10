// Login and sign up: a short introduction on the left, the form card on the right.
export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <section className="hero">
        <span className="eyebrow">Blood glucose tracker</span>
        <h1 className="hero-title">
          Every reading,
          <br />
          <em>understood.</em>
        </h1>
        <p className="hero-text">
          Log up to four readings a day and see clear daily and monthly reports – then share them with your doctor in
          one click.
        </p>
        <div className="divider" aria-hidden="true">
          <span />
        </div>
        <ul className="hero-points">
          <li>
            <span className="dot" /> Four daily slots, from fasting to after dinner
          </li>
          <li>
            <span className="dot" /> Daily, month-to-date and monthly reports
          </li>
          <li>
            <span className="dot" /> Read-only access for the doctors you choose
          </li>
        </ul>
      </section>

      <div className="card auth-card">
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
        {children}
      </div>
    </div>
  );
}
