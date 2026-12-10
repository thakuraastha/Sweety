import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import CitedText from '../components/CitedText';
import SourceList from '../components/SourceList';
import { AlertIcon, SendIcon, ShieldIcon } from '../components/Icons';
import { api } from '../api/client';

const MODE_LABELS = { ai: 'AI answer from verified sources', library: 'From the verified library', none: '' };

function AssistantMessage({ message }) {
  return (
    <div className="chat-message chat-assistant">
      {message.notice && (
        <div className="chat-notice" role="alert">
          <AlertIcon width={18} height={18} />
          <p>{message.notice}</p>
        </div>
      )}
      <CitedText text={message.content} sources={message.sources} />
      <SourceList sources={message.sources} />
      {message.mode && MODE_LABELS[message.mode] && <span className="chat-mode">{MODE_LABELS[message.mode]}</span>}
    </div>
  );
}

// Chat with the assistant. Answers only come from Sweety's curated, source-cited library.
export default function AssistantPage() {
  const location = useLocation();
  const [status, setStatus] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState(location.state?.question || '');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    api.assistantStatus().then(setStatus).catch(() => setStatus(null));
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  async function send(text) {
    const question = text.trim();
    if (!question || sending) return;
    setError('');
    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, { role: 'user', content: question }]);
    setInput('');
    setSending(true);
    try {
      const result = await api.askAssistant(question, history);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: result.answer, sources: result.sources, mode: result.mode, notice: result.notice },
      ]);
    } catch (err) {
      setError(err.message);
      setMessages((prev) => prev.slice(0, -1));
      setInput(question);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      send(input);
    }
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Assistant"
        title="Ask"
        accent="Sweety"
        subtitle="Questions about glucose, food, activity or your readings. Every answer comes from public health sources and shows them."
      />

      <section className="card chat-card" aria-label="Chat with the assistant">
        <div className="chat-trust">
          <ShieldIcon width={18} height={18} />
          <span>
            Answers only from {status ? `${status.sources} verified articles` : 'verified articles'}
            {status?.organisations?.length ? ` by ${status.organisations.join(', ')}` : ''}. No guessing: if it isn't in
            the library, the assistant says so.
          </span>
        </div>

        <div className="chat-log" aria-live="polite">
          {messages.length === 0 && (
            <div className="chat-empty">
              <p className="muted">Try one of these:</p>
              <div className="chip-row">
                {(status?.suggestedQuestions || []).map((q) => (
                  <button key={q} type="button" className="chip" onClick={() => send(q)}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message, i) =>
            message.role === 'user' ? (
              <div key={i} className="chat-message chat-user">
                <p>{message.content}</p>
              </div>
            ) : (
              <AssistantMessage key={i} message={message} />
            )
          )}

          {sending && (
            <div className="chat-message chat-assistant chat-typing" aria-label="The assistant is answering">
              <span />
              <span />
              <span />
            </div>
          )}
          <div ref={endRef} />
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form
          className="chat-input"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <label htmlFor="chat-message" className="visually-hidden">
            Your question
          </label>
          <textarea
            id="chat-message"
            ref={inputRef}
            rows={1}
            maxLength={1000}
            placeholder="Ask about lows, highs, meals, activity…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button type="submit" className="btn btn-primary" disabled={sending || !input.trim()} aria-label="Send">
            <SendIcon width={16} height={16} /> Send
          </button>
        </form>

        <p className="chat-disclaimer">
          General information, not medical advice. It can't diagnose or change medicines. In an emergency call{' '}
          {status?.emergencyNumber || 'your local emergency number'}.
        </p>
      </section>
    </div>
  );
}
