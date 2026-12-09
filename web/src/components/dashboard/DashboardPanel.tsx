import type { ReactNode } from "react";

type DashboardPanelProps = {
  id: string;
  title: string;
  children: ReactNode;
};

export function DashboardPanel({ id, title, children }: DashboardPanelProps) {
  return (
    <article className="dashboard-panel" aria-labelledby={id}>
      <header className="dashboard-panel-header">
        <h2 id={id}>{title}</h2>
      </header>
      {children}
    </article>
  );
}
