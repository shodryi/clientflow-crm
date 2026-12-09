import { useEffect, useState } from "react";
import type { SyntheticEvent } from "react";
import { Link } from "react-router";

import { ClientFields } from "../components/clients/ClientFields";
import { LeadArrow, LeadPanel } from "../components/leads/LeadPresentation";
import { ApiError, apiRequest } from "../lib/api";
import type { Client, CreateClientResponse } from "../types/client";

// Convierte una fecha ISO en texto simple.
function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("es-AR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

// Página de clientes.
// Permite listar clientes y crear un cliente nuevo.
export function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");

  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);

  // Carga clientes desde GET /clients.
  async function loadClients() {
    const response = await apiRequest<Client[]>("/clients", {
      auth: true,
    });

    setClients(response);
  }

  // Cargamos clientes al entrar en la página.
  useEffect(() => {
    async function loadPageData() {
      try {
        setLoadError("");
        setIsLoading(true);

        await loadClients();
      } catch (err) {
        setClients([]);

        if (err instanceof ApiError) {
          setLoadError(err.message);
        } else {
          setLoadError("No se pudieron cargar los clientes.");
        }
      } finally {
        setIsLoading(false);
      }
    }

    loadPageData();
  }, []);

  // Limpia el formulario de creación.
  function clearForm(): void {
    setName("");
    setEmail("");
    setPhone("");
    setCompany("");
  }

  // Crea un cliente usando POST /clients.
  async function handleCreateClient(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setFormError("");
      setSuccessMessage("");
      setIsCreating(true);

      // Armamos el body solo con campos que realmente tienen valor.
      // Esto evita enviar strings vacíos al backend.
      const body: {
        name: string;
        email?: string;
        phone?: string;
        company?: string;
      } = {
        name: name.trim(),
      };

      if (email.trim()) {
        body.email = email.trim();
      }

      if (phone.trim()) {
        body.phone = phone.trim();
      }

      if (company.trim()) {
        body.company = company.trim();
      }

      const response = await apiRequest<CreateClientResponse>("/clients", {
        method: "POST",
        auth: true,
        body,
      });

      setClients((currentClients) => [response.client, ...currentClients]);
      clearForm();
      setSuccessMessage("Cliente creado correctamente.");
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
      } else {
        setFormError("No se pudo crear el cliente.");
      }
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <div className="crm-page clients-page">
      <header className="lead-page-heading"><h1>Gestión de clientes</h1></header>

      {loadError && (
        <article className="error-box lead-feedback" role="alert">
          <h2>No se pudieron cargar los clientes</h2>
          <p>{loadError}</p>
        </article>
      )}

      {!loadError && (
        <>
          {formError && (
            <article className="error-box lead-feedback" role="alert">
              <h2>No se pudo crear el cliente</h2>
              <p>{formError}</p>
            </article>
          )}
          {successMessage && <div className="success-box lead-feedback" role="status">{successMessage}</div>}

          <div className="clients-management-grid">
            <section className="lead-panel leads-results" aria-labelledby="clients-list-title">
              <header className="leads-results-header">
                <h2 id="clients-list-title">Clientes registrados</h2>
                <span className="lead-secondary">{clients.length} clientes</span>
              </header>

              {isLoading ? (
                <p className="lead-empty-state" role="status">Cargando clientes...</p>
              ) : clients.length === 0 ? (
                <p className="lead-empty-state">No hay clientes cargados todavía.</p>
              ) : (
                <div className="leads-table-scroll" tabIndex={0} role="region" aria-label="Tabla de clientes, desplazamiento horizontal">
                  <table className="leads-table clients-table" aria-labelledby="clients-list-title">
                    <thead>
                      <tr>
                        <th scope="col">ID</th>
                        <th scope="col">Cliente</th>
                        <th scope="col">Empresa</th>
                        <th scope="col">Teléfono</th>
                        <th scope="col" className="lead-numeric">Leads asociados</th>
                        <th scope="col">Creado</th>
                        <th scope="col">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {clients.map((client) => (
                        <tr key={client.id}>
                          <td className="lead-id">{client.id}</td>
                          <td className="lead-person">
                            <strong>{client.name}</strong>
                            <small>{client.email || "Sin email"}</small>
                          </td>
                          <td>{client.company || "—"}</td>
                          <td className="client-phone">{client.phone || "—"}</td>
                          <td className="lead-numeric">{client._count?.leads ?? 0}</td>
                          <td className="lead-date">{formatDate(client.createdAt)}</td>
                          <td>
                            <Link className="lead-detail-link" to={`/clients/${client.id}`}>
                              Ver detalle<LeadArrow />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <aside className="client-create-panel" aria-label="Creación de cliente">
              <LeadPanel id="new-client-title" title="Nuevo cliente">
                <form className="client-form" onSubmit={handleCreateClient}>
                  <ClientFields
                    name={name} email={email} phone={phone} company={company}
                    onNameChange={setName} onEmailChange={setEmail}
                    onPhoneChange={setPhone} onCompanyChange={setCompany}
                    creating
                  />
                  <button
                    className="primary-button crm-button client-form-submit"
                    disabled={isCreating || !name.trim()}
                  >
                    {isCreating ? "Creando..." : "Crear cliente"}
                  </button>
                </form>
              </LeadPanel>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
