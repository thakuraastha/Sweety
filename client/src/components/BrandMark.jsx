// Sweety logo: a blood drop with a blue gradient.
export default function BrandMark({ className = 'brand-mark' }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="sweety-drop" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7dbfe6" />
          <stop offset="1" stopColor="#2a6bb5" />
        </linearGradient>
      </defs>
      <path d="M16 3s-9 10.3-9 15.8a9 9 0 0 0 18 0C25 13.3 16 3 16 3z" fill="url(#sweety-drop)" />
      <path d="M11.6 19.5a4.6 4.6 0 0 0 3.4 4.3" stroke="#fff" strokeOpacity="0.7" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </svg>
  );
}
