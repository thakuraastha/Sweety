// Page title block: small uppercase label, a large light heading with one
// highlighted word, and a short description. `children` go on the right (e.g. a date picker).
export default function PageHeader({ eyebrow, title, accent, subtitle, children }) {
  return (
    <div className="page-header">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>
          {title} {accent && <em>{accent}</em>}
        </h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}
