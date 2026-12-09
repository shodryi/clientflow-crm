import type { LeadStatusCount } from "../../types/dashboard";

type DashboardBarProps = {
  label: string;
  count: number;
  width: string;
  status?: LeadStatusCount["status"];
};

// La escala se recibe del dashboard: este componente solo presenta los datos.
export function DashboardBar({ label, count, width, status }: DashboardBarProps) {
  return (
    <div className="dashboard-bar">
      <span className="dashboard-bar-label">{label}</span>
      <div className="dashboard-bar-track" aria-hidden="true">
        <div
          className={`dashboard-bar-fill${status ? ` dashboard-bar-fill--${status}` : ""}`}
          style={{ width }}
        />
      </div>
      <strong className="dashboard-bar-value">{count}</strong>
    </div>
  );
}
