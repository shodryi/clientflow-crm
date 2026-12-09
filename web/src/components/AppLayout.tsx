import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";

import { useAuth } from "../hooks/useAuth";
import { apiRequest } from "../lib/api";
import { BrandSymbol } from "./BrandSymbol";

type ApiConnectionStatus = "checking" | "online" | "offline";

type HealthResponse = {
  status: string;
  message: string;
};

// Layout principal para pantallas privadas.
// Tiene sidebar, header y contenido.
// También verifica si el backend está conectado usando GET /health.
export function AppLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const [apiStatus, setApiStatus] =
    useState<ApiConnectionStatus>("checking");

  // Chequea la API al cargar el layout, al cambiar de ruta,
  // al volver a enfocar la ventana y cada 10 segundos.
  useEffect(() => {
    // El callback pertenece a esta suscripción y se retira en su limpieza.
    async function checkApiStatus(): Promise<void> {
      try {
        await apiRequest<HealthResponse>("/health");
        setApiStatus("online");
      } catch {
        setApiStatus("offline");
      }
    }

    void checkApiStatus();

    const intervalId = window.setInterval(() => {
      void checkApiStatus();
    }, 10000);

    window.addEventListener("focus", checkApiStatus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", checkApiStatus);
    };
  }, [location.pathname]);

  const apiStatusText =
    apiStatus === "online"
      ? "API conectada"
      : apiStatus === "offline"
        ? "API no conectada"
        : "Verificando API...";

  const section = location.pathname.split("/")[1];
  const sectionTitle =
    { dashboard: "Panel", leads: "Leads", clients: "Clientes", "public-lead": "Formulario público" }[
      section
    ] ?? "ClientFlow";
  const isDetail = location.pathname.split("/").filter(Boolean).length > 1;

  return (
    <div className="workspace-shell">
      <aside className="workspace-sidebar">
        <Link to="/dashboard" className="workspace-brand">
          <BrandSymbol />
          <span className="workspace-brand-text">
            <strong>ClientFlow.</strong>
            <small>Mini CRM</small>
          </span>
        </Link>

        <p className="workspace-nav-heading" id="management-heading">Gestión</p>
        <nav className="workspace-nav" aria-labelledby="management-heading">
          <NavLink to="/dashboard">Panel</NavLink>
          <NavLink to="/leads">Leads</NavLink>
          <NavLink to="/clients">Clientes</NavLink>
          <NavLink to="/public-lead">Formulario público</NavLink>
        </nav>

        <footer className="workspace-account">
          <div className="workspace-user">
            <span className="workspace-user-label">Sesión iniciada</span>
            <strong>{user?.name}</strong>
          </div>
          <button className="secondary-button workspace-logout" onClick={logout}>
            Cerrar sesión
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M8 4H4v12h4m4-10 4 4-4 4m-5-4h9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </footer>
      </aside>

      <main className="workspace-main">
        <header className="workspace-topbar">
          <nav className="workspace-breadcrumb" aria-label="Ruta actual">
            <Link to="/dashboard">ClientFlow Web</Link>
            <span aria-hidden="true">/</span>
            {isDetail ? (
              <>
                <Link to={`/${section}`}>{sectionTitle}</Link>
                <span aria-hidden="true">/</span>
                <span aria-current="page">Detalle</span>
              </>
            ) : <span aria-current="page">{sectionTitle}</span>}
          </nav>
          <p className={`workspace-api-status api-status api-status-${apiStatus}`} role="status">
            {apiStatusText}
          </p>
        </header>

        {/* Reinicia la aparición por ruta, manteniendo sidebar y header montados. */}
        <section className="content workspace-content" key={location.pathname}>
          <Outlet />
        </section>
      </main>
    </div>
  );
}
