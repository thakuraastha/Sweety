import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertIcon, ChatIcon, ExternalIcon } from './Icons';

// Shown right after saving a risky reading: what to do now (from official sources),
// and whether the patient's doctor was informed.
export default function ImmediateHelp({ result, onClose }) {
  const closeRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!result) return null;
  const urgent = result.alerts.some((a) => a.severity === 'urgent');
  const main = result.alerts[0];
  const isLow = result.alerts.some((a) => a.type === 'low' || a.type === 'very_low' || a.type === 'repeated_lows');

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`card modal ${urgent ? 'modal-urgent' : 'modal-warning'}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <span className="modal-icon">
            <AlertIcon width={22} height={22} />
          </span>
          <div>
            <span className="eyebrow">{urgent ? 'Act now' : 'Heads up'}</span>
            <h2 id="help-title">{main.title}</h2>
            <p className="muted">{result.alerts.map((a) => a.message).join(' ')}</p>
          </div>
        </div>

        {result.help.map((item) => (
          <div key={item.id} className="help-block">
            <h3>{item.title}</h3>
            <p>{item.text}</p>
            <a href={item.url} target="_blank" rel="noreferrer" className="small">
              Source: {item.organisation} <ExternalIcon />
            </a>
          </div>
        ))}

        <p className={`notify-note ${result.doctorsNotified ? 'is-sent' : ''}`}>
          {result.doctorsNotified
            ? `Your doctor${result.doctorsNotified > 1 ? 's have' : ' has'} been notified.`
            : 'No doctor is linked to your account yet. Add one under "My doctors" so they are told about readings like this.'}
        </p>

        <div className="form-actions">
          <button type="button" className="btn btn-primary" ref={closeRef} onClick={onClose}>
            Got it
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() =>
              navigate('/assistant', {
                state: { question: isLow ? 'What should I do if my sugar is low?' : 'What should I do if my sugar is very high?' },
              })
            }
          >
            <ChatIcon width={16} height={16} /> Ask the assistant
          </button>
        </div>
      </div>
    </div>
  );
}
