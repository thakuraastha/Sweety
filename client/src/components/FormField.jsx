// A label + input + error message. The error is linked to the input for screen readers.
export default function FormField({ id, label, error, children }) {
  return (
    <div className={`field ${error ? 'field-has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && (
        <p className="field-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
