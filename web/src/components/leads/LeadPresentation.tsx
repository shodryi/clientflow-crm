import type { ReactNode } from "react";
import { Link } from "react-router";

import { getStatusLabel } from "../../lib/labels";

export function LeadPanel({ id, title, children }: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="lead-panel" aria-labelledby={id}>
      <header className="lead-panel-heading"><h2 id={id}>{title}</h2></header>
      {children}
    </section>
  );
}

export function LeadStatusBadge({ status }: { status: string }) {
  return <span className={`lead-status lead-status--${status}`}>{getStatusLabel(status)}</span>;
}

export function LeadArrow({ back = false }: { back?: boolean }) {
  return (
    <svg className={`lead-arrow${back ? " lead-arrow--back" : ""}`} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M4 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LeadDetailLink({ id }: { id: number }) {
  return <Link className="lead-detail-link" to={`/leads/${id}`}>Ver detalle<LeadArrow /></Link>;
}

export function LeadSearchIcon() {
  return (
    <svg className="lead-search-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="8.5" cy="8.5" r="5.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="m13 13 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
