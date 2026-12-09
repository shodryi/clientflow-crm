import { useEffect, useMemo, useState } from "react";

import { DashboardBar } from "../components/dashboard/DashboardBar";
import { DashboardPanel } from "../components/dashboard/DashboardPanel";
import { ApiError, apiRequest } from "../lib/api";
import { getSourceLabel, getStatusLabel } from "../lib/labels";
import type { DashboardStats } from "../types/dashboard";

// Convierte un número decimal en texto de porcentaje.
// Ejemplo: 8.33 -> "8.33%"
function formatPercent(value: number): string {
  return `${value}%`;
}

// Calcula el ancho de una barra visual.
// Si max es 0, devolvemos 0 para evitar división inválida.
function getBarWidth(count: number, max: number): string {
  if (max === 0) {
    return "0%";
  }

  return `${Math.round((count / max) * 100)}%`;
}

// Página de dashboard.
// Consume GET /dashboard/stats del backend.
export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // Cargamos las estadísticas reales al entrar al dashboard.
  useEffect(() => {
    async function loadDashboardStats() {
      try {
        setError("");

        const response = await apiRequest<DashboardStats>("/dashboard/stats", {
          auth: true,
        });

        setStats(response);
      } catch (err) {
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError("No se pudo cargar el panel.");
        }
      } finally {
        setIsLoading(false);
      }
    }

    loadDashboardStats();
  }, []);

  // Calculamos el mayor count de status para dibujar barras proporcionales.
  const maxStatusCount = useMemo(() => {
    if (!stats) {
      return 0;
    }

    return Math.max(...stats.leadsByStatus.map((item) => item.count), 0);
  }, [stats]);

  // Calculamos el mayor count de source para dibujar barras proporcionales.
  const maxSourceCount = useMemo(() => {
    if (!stats) {
      return 0;
    }

    return Math.max(...stats.leadsBySource.map((item) => item.count), 0);
  }, [stats]);

  if (isLoading) {
    return (
      <div className="dashboard">
        <article className="dashboard-panel dashboard-message" role="status">
          <p>Cargando estadísticas del dashboard...</p>
        </article>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard">
        <article className="error-box dashboard-error" role="alert">
          <h3>No se pudo cargar el dashboard</h3>
          <p>{error}</p>
        </article>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="dashboard">
        <article className="dashboard-panel dashboard-message">
          <p>No hay estadísticas disponibles.</p>
        </article>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header className="dashboard-heading">
        <h1>Resumen general</h1>
      </header>

      <dl className="dashboard-metrics" aria-label="Métricas generales">
        <div className="dashboard-stat">
          <dt>Leads totales</dt>
          <dd className="dashboard-stat-value">{stats.totals.leads}</dd>
          <dd className="dashboard-stat-description">Contactos recibidos desde formularios.</dd>
        </div>

        <div className="dashboard-stat">
          <dt>Clientes totales</dt>
          <dd className="dashboard-stat-value">{stats.totals.clients}</dd>
          <dd className="dashboard-stat-description">Clientes cargados en el CRM.</dd>
        </div>

        <div className="dashboard-stat">
          <dt>Notas totales</dt>
          <dd className="dashboard-stat-value">{stats.totals.notes}</dd>
          <dd className="dashboard-stat-description">Notas internas creadas por usuarios.</dd>
        </div>

        <div className="dashboard-stat">
          <dt>Tasa de conversión</dt>
          <dd className="dashboard-stat-value">{formatPercent(stats.performance.conversionRate)}</dd>
          <dd className="dashboard-stat-description">Leads cerrados sobre el total.</dd>
        </div>
      </dl>

      <div className="dashboard-row dashboard-row--overview">
        <DashboardPanel id="activity-title" title="Actividad">
          <dl className="dashboard-activity">
            <div><dt>Leads creados hoy</dt><dd>{stats.activity.leadsCreatedToday}</dd></div>
            <div><dt>Leads creados este mes</dt><dd>{stats.activity.leadsCreatedThisMonth}</dd></div>
            <div><dt>Leads cerrados</dt><dd>{stats.performance.closedLeads}</dd></div>
            <div><dt>Leads perdidos</dt><dd>{stats.performance.lostLeads}</dd></div>
            <div><dt>Tasa de pérdida</dt><dd>{formatPercent(stats.performance.lostRate)}</dd></div>
          </dl>
        </DashboardPanel>

        <DashboardPanel id="status-title" title="Leads por estado">
          <div className="dashboard-bars">
            {stats.leadsByStatus.map((item) => (
              <DashboardBar
                key={item.status}
                label={getStatusLabel(item.status)}
                count={item.count}
                width={getBarWidth(item.count, maxStatusCount)}
                status={item.status}
              />
            ))}
          </div>
        </DashboardPanel>
      </div>

      <div className="dashboard-row dashboard-row--sources">
        <DashboardPanel id="source-title" title="Leads por origen">
          <div className="dashboard-bars">
            {stats.leadsBySource.map((item) => (
              <DashboardBar
                key={item.source}
                label={getSourceLabel(item.source)}
                count={item.count}
                width={getBarWidth(item.count, maxSourceCount)}
              />
            ))}
          </div>
        </DashboardPanel>

        <DashboardPanel id="recent-title" title="Leads recientes">
          <div className="dashboard-table-wrapper">
            <table className="dashboard-table" aria-labelledby="recent-title">
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Nombre</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Origen</th>
                </tr>
              </thead>

              <tbody>
                {stats.recentLeads.map((lead) => (
                  <tr key={lead.id}>
                    <td>{lead.id}</td>
                    <td>
                      <strong>{lead.name}</strong>
                      <small>{lead.email}</small>
                    </td>
                    <td>
                      <span className={`status-badge status-${lead.status}`}>
                        {getStatusLabel(lead.status)}
                      </span>
                    </td>
                    <td>{getSourceLabel(lead.source)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DashboardPanel>
      </div>
    </div>
  );
}
