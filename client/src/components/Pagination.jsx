import { ChevronLeftIcon, ChevronRightIcon } from './Icons';

export default function Pagination({ page, totalPages, total, unit = 'days', onChange }) {
  if (totalPages <= 1) return null;

  return (
    <div className="pagination">
      <button type="button" className="btn btn-small btn-secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeftIcon width={14} height={14} /> Newer
      </button>
      <span>
        Page {page} of {totalPages} · {total} {unit}
      </span>
      <button
        type="button"
        className="btn btn-small btn-secondary"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Older <ChevronRightIcon width={14} height={14} />
      </button>
    </div>
  );
}
