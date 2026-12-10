export default function EmptyState({ title, children }) {
  return (
    <div className="empty-state">
      <div className="empty-icon" aria-hidden="true">
        ◌
      </div>
      <p className="empty-title">{title}</p>
      {children && <p className="empty-text">{children}</p>}
    </div>
  );
}
