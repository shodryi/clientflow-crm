export function PendingSpinner() {
  return <span className="public-spinner" aria-hidden="true" />;
}

export function SlowConnectionNotice({ visible, consultation = false }: {
  visible: boolean;
  consultation?: boolean;
}) {
  if (!visible) return null;

  return (
    <div className="public-slow-notice" role="status">
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.4" />
        <path d="M10 9v5m0-8v.1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <div>
        <strong>La conexión está tardando un poco más.</strong>
        <p>El servidor de esta demo puede estar iniciándose después de un período de inactividad. {consultation ? "No hace falta volver a enviar la consulta." : "No hace falta volver a iniciar sesión."}</p>
      </div>
    </div>
  );
}
