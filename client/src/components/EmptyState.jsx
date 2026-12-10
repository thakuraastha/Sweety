import { ChartIcon } from './Icons';

export default function EmptyState({ title, children, icon = <ChartIcon width={24} height={24} /> }) {
  return (
    <div className="empty-state">
      <div className="empty-icon" aria-hidden="true">
        {icon}
      </div>
      <p className="empty-title">{title}</p>
      {children && <p className="empty-text">{children}</p>}
    </div>
  );
}
