import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SourceList from './SourceList';
import Skeleton from './Skeleton';
import { AlertIcon, CheckIcon, ChatIcon, SparkleIcon } from './Icons';

const LEVEL = {
  urgent: { className: 'finding-urgent', label: 'Urgent', Icon: AlertIcon },
  warning: { className: 'finding-warning', label: 'Needs attention', Icon: AlertIcon },
  info: { className: 'finding-info', label: 'Tip', Icon: SparkleIcon },
  good: { className: 'finding-good', label: 'Good news', Icon: CheckIcon },
};

/**
 * Findings from the patient's readings with cited lifestyle suggestions.
 * loadInsights: () => Promise<insights>; loadNote (optional): () => Promise<{ note, mode }>
 */
export default function InsightsPanel({ loadInsights, loadNote, askLink = true }) {
  const [insights, setInsights] = useState(null);
  const [note, setNote] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    loadInsights()
      .then((data) => !cancelled && setInsights(data))
      .catch((err) => !cancelled && setError(err.message));
    loadNote?.()
      .then((data) => !cancelled && setNote(data))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [loadInsights, loadNote]);

  return (
    <section className="card insights-card" aria-label="Personal insights">
      <header className="card-header">
        <div>
          <span className="eyebrow">Personal insights</span>
          <h2>What your readings say</h2>
        </div>
        {insights && <span className="report-range">{insights.range.label}</span>}
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {!insights && !error && (
        <div aria-label="Loading insights">
          <Skeleton height={14} width="70%" />
          <Skeleton height={64} style={{ marginTop: 14 }} />
          <Skeleton height={64} style={{ marginTop: 10 }} />
        </div>
      )}

      {insights && (
        <>
          {loadNote && (
            <div className="coach-note">
              <SparkleIcon width={18} height={18} />
              <div>
                {note ? <p>{note.note}</p> : <Skeleton height={14} width="90%" />}
                {note?.mode === 'ai' && <span className="chat-mode">Written by AI from the findings below</span>}
              </div>
            </div>
          )}
          {!loadNote && <p className="muted small">{insights.summary}</p>}

          <ul className="findings">
            {insights.findings.map((finding) => {
              const level = LEVEL[finding.level] || LEVEL.info;
              return (
                <li key={finding.id} className={`finding ${level.className}`}>
                  <div className="finding-head">
                    <level.Icon width={18} height={18} />
                    <div>
                      <span className="finding-level">{level.label}</span>
                      <h3>{finding.title}</h3>
                    </div>
                  </div>
                  <p className="finding-detail">{finding.detail}</p>
                  {finding.suggestions.length > 0 && (
                    <ul className="suggestions">
                      {finding.suggestions.map((s, i) => (
                        <li key={i}>
                          {s.text}{' '}
                          <a
                            className="cite"
                            href={insights.sources.find((src) => src.number === s.source)?.url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {s.source}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>

          <SourceList sources={insights.sources} title="Suggestions are based on" />

          <div className="insights-foot">
            <span className="muted small">
              Suggestions are general lifestyle information from public health sources. Your doctor knows what fits you
              best.
            </span>
            {askLink && (
              <Link to="/assistant" className="btn btn-secondary btn-small">
                <ChatIcon width={16} height={16} /> Ask the assistant
              </Link>
            )}
          </div>
        </>
      )}
    </section>
  );
}
