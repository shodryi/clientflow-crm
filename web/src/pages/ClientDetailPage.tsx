import { useEffect, useState } from "react";
import type { SyntheticEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { ClientFields } from "../components/clients/ClientFields";
import { LeadArrow, LeadPanel, LeadStatusBadge } from "../components/leads/LeadPresentation";
import { ApiError, apiRequest } from "../lib/api";
import { getSourceLabel } from "../lib/labels";
import type {
  ClientDetail,
  DeleteClientResponse,
  UpdateClientResponse,
} from "../types/client";

// Convierte una fecha ISO en texto legible.
function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("es-AR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Página de detalle de cliente.
// Permite ver sus datos, editarlo, ver leads asociados y borrarlo.
export function ClientDetailPage() {
  const params = useParams();
  const navigate = useNavigate();

  const clientId = params.id;

  const [client, setClient] = useState<ClientDetail | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Carga el detalle usando GET /clients/:id.
  async function loadClientDetail() {
    if (!clientId) {
      return;
    }

    const response = await apiRequest<ClientDetail>(`/clients/${clientId}`, {
      auth: true,
    });

    setClient(response);
    setName(response.name);
    setEmail(response.email ?? "");
    setPhone(response.phone ?? "");
    setCompany(response.company ?? "");
  }

  // Carga datos iniciales.
  useEffect(() => {
    async function loadPageData() {
      try {
        setError("");
        setIsLoading(true);

        await loadClientDetail();
      } catch (err) {
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError("No se pudo cargar el cliente.");
        }
      } finally {
        setIsLoading(false);
      }
    }

    loadPageData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);

  // Actualiza cliente usando PUT /clients/:id.
  async function handleUpdateClient(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!clientId) {
      return;
    }

    try {
      setError("");
      setSuccessMessage("");
      setIsUpdating(true);

      const body: {
        name?: string;
        email?: string;
        phone?: string;
        company?: string;
      } = {};

      if (name.trim()) {
        body.name = name.trim();
      }

      if (email.trim()) {
        body.email = email.trim();
      }

      if (phone.trim()) {
        body.phone = phone.trim();
      }

      if (company.trim()) {
        body.company = company.trim();
      }

      const response = await apiRequest<UpdateClientResponse>(
        `/clients/${clientId}`,
        {
          method: "PUT",
          auth: true,
          body,
        }
      );

      setClient((currentClient) =>
        currentClient
          ? {
              ...currentClient,
              ...response.client,
            }
          : {
              ...response.client,
              leads: [],
            }
      );

      setSuccessMessage("Cliente actualizado correctamente.");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("No se pudo actualizar el cliente.");
      }
    } finally {
      setIsUpdating(false);
    }
  }

  // Borra cliente usando DELETE /clients/:id.
  async function handleDeleteClient() {
    if (!clientId) {
      return;
    }

    const confirmed = window.confirm(
      "¿Seguro que querés borrar este cliente? Sus leads quedarán sin cliente asociado."
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");
      setSuccessMessage("");
      setIsDeleting(true);

      await apiRequest<DeleteClientResponse>(`/clients/${clientId}`, {
        method: "DELETE",
        auth: true,
      });

      navigate("/clients");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("No se pudo borrar el cliente.");
      }
    } finally {
      setIsDeleting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="crm-page client-detail-page">
        <div className="lead-panel lead-empty-state" role="status">Cargando detalle del cliente...</div>
      </div>
    );
  }

  if (error && !client) {
    return (
      <div className="crm-page client-detail-page">
        <article className="lead-panel lead-empty-state" role="alert">
          <h1>No se pudo cargar el cliente</h1>
          <p>{error}</p>
          <Link className="lead-back-link" to="/clients"><LeadArrow back />Volver a clientes</Link>
        </article>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="crm-page client-detail-page">
        <article className="lead-panel lead-empty-state">
          <h1>Cliente no encontrado.</h1>
          <Link className="lead-back-link" to="/clients"><LeadArrow back />Volver a clientes</Link>
        </article>
      </div>
    );
  }

  return (
    <div className="crm-page client-detail-page">
      <header className="lead-detail-heading">
        <Link className="lead-back-link" to="/clients"><LeadArrow back />Volver</Link>
        <div className="lead-page-heading">
          <h1>{client.name}</h1>
          <button
            className="danger-button crm-button"
            disabled={isDeleting}
            onClick={handleDeleteClient}
          >
            {isDeleting ? "Borrando..." : "Borrar cliente"}
          </button>
        </div>
      </header>

      {error && <div className="error-box lead-feedback" role="alert">{error}</div>}
      {successMessage && <div className="success-box lead-feedback" role="status">{successMessage}</div>}

      <div className="client-detail-grid">
        <div className="client-detail-main">
          <LeadPanel id="client-information-title" title="Datos del cliente">
            <dl className="lead-information">
              <div><dt>Email</dt><dd>{client.email || "Sin email"}</dd></div>
              <div><dt>Teléfono</dt><dd>{client.phone || "Sin teléfono"}</dd></div>
              <div><dt>Empresa</dt><dd>{client.company || "Sin empresa"}</dd></div>
              <div>
                <dt>Creado</dt>
                <dd><time dateTime={client.createdAt}>{formatDateTime(client.createdAt)}</time></dd>
              </div>
              <div>
                <dt>Actualizado</dt>
                <dd><time dateTime={client.updatedAt}>{formatDateTime(client.updatedAt)}</time></dd>
              </div>
            </dl>
          </LeadPanel>

          <section className="lead-panel leads-results" aria-labelledby="client-leads-title">
            <header className="leads-results-header">
              <h2 id="client-leads-title">Leads asociados</h2>
              <span className="lead-secondary">{client.leads.length} leads</span>
            </header>
            {client.leads.length === 0 ? (
              <p className="lead-empty-state">Este cliente todavía no tiene leads asociados.</p>
            ) : (
              <div className="leads-table-scroll" tabIndex={0} role="region" aria-label="Leads asociados, desplazamiento horizontal">
                <table className="leads-table client-associated-table" aria-labelledby="client-leads-title">
                  <thead>
                    <tr>
                      <th scope="col">ID</th>
                      <th scope="col">Lead</th>
                      <th scope="col">Estado</th>
                      <th scope="col">Origen</th>
                      <th scope="col">Creado</th>
                      <th scope="col">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {client.leads.map((lead) => (
                      <tr key={lead.id}>
                        <td className="lead-id">{lead.id}</td>
                        <td className="lead-person">
                          <strong>{lead.name}</strong>
                          <small>{lead.email}</small>
                        </td>
                        <td><LeadStatusBadge status={lead.status} /></td>
                        <td>{getSourceLabel(lead.source)}</td>
                        <td className="lead-date">{formatDateTime(lead.createdAt)}</td>
                        <td>
                          <Link className="lead-detail-link" to={`/leads/${lead.id}`}>
                            Ver lead<LeadArrow />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside className="client-edit-panel" aria-label="Edición del cliente">
          <LeadPanel id="edit-client-title" title="Editar cliente">
            <form className="client-form" onSubmit={handleUpdateClient}>
              <ClientFields
                name={name} email={email} phone={phone} company={company}
                onNameChange={setName} onEmailChange={setEmail}
                onPhoneChange={setPhone} onCompanyChange={setCompany}
              />
              <button
                className="primary-button crm-button client-form-submit"
                disabled={isUpdating || !name.trim()}
              >
                {isUpdating ? "Guardando..." : "Guardar cambios"}
              </button>
            </form>
          </LeadPanel>
        </aside>
      </div>
    </div>
  );
}
