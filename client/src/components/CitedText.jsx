// Renders an answer: paragraphs, "- " bullet lists, and [1]-style citations as links to the sources.
function renderInline(text, sources, keyPrefix) {
  const parts = text.split(/(\[\d+\])/g);
  return parts.map((part, i) => {
    const match = /^\[(\d+)\]$/.exec(part);
    if (!match) return <span key={`${keyPrefix}-${i}`}>{part}</span>;
    const source = sources.find((s) => s.number === Number(match[1]));
    if (!source) return null;
    return (
      <a
        key={`${keyPrefix}-${i}`}
        className="cite"
        href={source.url}
        target="_blank"
        rel="noreferrer"
        title={`${source.title} – ${source.organisation}`}
      >
        {source.number}
      </a>
    );
  });
}

export default function CitedText({ text, sources = [] }) {
  const blocks = [];
  let list = null;
  text.split('\n').forEach((raw) => {
    const line = raw.trim();
    if (/^[-*•]\s+/.test(line)) {
      if (!list) {
        list = [];
        blocks.push({ type: 'list', items: list });
      }
      list.push(line.replace(/^[-*•]\s+/, ''));
    } else {
      list = null;
      if (line) blocks.push({ type: 'p', text: line.replace(/\*\*(.+?)\*\*/g, '$1') });
    }
  });

  return (
    <div className="cited-text">
      {blocks.map((block, i) =>
        block.type === 'list' ? (
          <ul key={i}>
            {block.items.map((item, j) => (
              <li key={j}>{renderInline(item.replace(/\*\*(.+?)\*\*/g, '$1'), sources, `${i}-${j}`)}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{renderInline(block.text, sources, String(i))}</p>
        )
      )}
    </div>
  );
}
