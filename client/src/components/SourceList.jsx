import { ExternalIcon } from './Icons';

// Numbered list of the official sources an answer or suggestion is based on.
export default function SourceList({ sources, title = 'Sources' }) {
  if (!sources?.length) return null;
  return (
    <div className="source-list">
      <span className="source-list-title">{title}</span>
      <ol>
        {sources.map((s) => (
          <li key={s.number} value={s.number}>
            <a href={s.url} target="_blank" rel="noreferrer">
              {s.title}
              <ExternalIcon />
            </a>
            <span className="muted"> · {s.organisation}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
