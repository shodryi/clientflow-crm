import { useEffect, useState } from "react";
import type { SyntheticEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { LeadArrow, LeadPanel, LeadStatusBadge } from "../components/leads/LeadPresentation";

import { ApiError, apiRequest } from "../lib/api";
import { getSourceLabel, getStatusLabel } from "../lib/labels";
import type { Client } from "../types/client";
import type {
  DeleteLeadResponse,
  Lead,
  LeadStatus,
  UpdateLeadClientResponse,
  UpdateLeadStatusResponse,
} from "../types/lead";
import type {
  CreateNoteResponse,
  DeleteNoteResponse,
  Note,
} from "../types/note";

// Estados disponibles para actualizar un lead.
const statusOptions: LeadStatus[] = [
  "new",
  "contacted",
  "quoted",
  "closed",
  "lost",
];

// Convierte fecha ISO a texto legible.
function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("es-AR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Página de detalle de lead.
// Permite ver datos, cambiar estado, asociar cliente, crear notas y borrar lead.
export function LeadDetailPage() {
  const params = useParams();
  const navigate = useNavigate();

  const leadId = params.id;

  const [lead, setLead] = useState<Lead | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);

  const [selectedStatus, setSelectedStatus] = useState<LeadStatus>("new");
  const [selectedClientId, setSelectedClientId] = useState("");
  const [noteContent, setNoteContent] = useState("");

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingStatus, setIsSavingStatus] = useState(false);
  const [isSavingClient, setIsSavingClient] = useState(false);
  const [isCreatingNote, setIsCreatingNote] = useState(false);
  const [isDeletingLead, setIsDeletingLead] = useState(false);

  // Carga el detalle del lead.
  async function loadLeadDetail() {
    if (!leadId) {
      return;
    }

    const response = await apiRequest<Lead>(`/leads/${leadId}`, {
      auth: true,
    });

    setLead(response);
    setSelectedStatus(response.status);
    setSelectedClientId(response.clientId ? String(response.clientId) : "");
    setNotes(response.notes ?? []);
  }

  // Carga clientes para el select de asociación.
  async function loadClients() {
    const response = await apiRequest<Client[]>("/clients", {
      auth: true,
    });

    setClients(response);
  }

  // Carga datos iniciales.
  useEffect(() => {
    async function loadPageData() {
      try {
        setError("");
        setIsLoading(true);

        await Promise.all([loadLeadDetail(), loadClients()]);
      } catch (err) {
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError("No se pudo cargar el detalle del lead.");
        }
      } finally {
        setIsLoading(false);
      }
    }

    loadPageData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadId]);

  // Actualiza el estado del lead.
  async function handleUpdateStatus(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!leadId) {
      return;
    }

    try {
      setError("");
      setSuccessMessage("");
      setIsSavingStatus(true);

      const response = await apiRequest<UpdateLeadStatusResponse>(
        `/leads/${leadId}/status`,
        {
          method: "PATCH",
          auth: true,
          body: {
            status: selectedStatus,
          },
        }
      );

      setLead((currentLead) =>
        currentLead
          ? {
              ...currentLead,
              status: response.lead.status,
              updatedAt: response.lead.updatedAt,
            }
          : response.lead
      );

      setSuccessMessage("Estado actualizado correctamente.");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("No se pudo actualizar el estado.");
      }
    } finally {
      setIsSavingStatus(false);
    }
  }

  // Asocia o desasocia el lead con un cliente.
  async function handleUpdateClient(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!leadId) {
      return;
    }

    const clientIdValue = selectedClientId ? Number(selectedClientId) : null;

    try {
      setError("");
      setSuccessMessage("");
      setIsSavingClient(true);

      const response = await apiRequest<UpdateLeadClientResponse>(
        `/leads/${leadId}/client`,
        {
          method: "PATCH",
          auth: true,
          body: {
            clientId: clientIdValue,
          },
        }
      );

      setLead((currentLead) =>
        currentLead
          ? {
              ...currentLead,
              clientId: response.lead.clientId,
              client: response.lead.client,
              updatedAt: response.lead.updatedAt,
            }
          : response.lead
      );

      setSuccessMessage(
        clientIdValue === null
          ? "Cliente desasociado correctamente."
          : "Cliente asociado correctamente."
      );
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("No se pudo actualizar el cliente asociado.");
      }
    } finally {
      setIsSavingClient(false);
    }
  }

  // Crea una nota interna para este lead.
  async function handleCreateNote(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!leadId || !noteContent.trim()) {
      return;
    }

    try {
      setError("");
      setSuccessMessage("");
      setIsCreatingNote(true);

      const response = await apiRequest<CreateNoteResponse>(
        `/leads/${leadId}/notes`,
        {
          method: "POST",
          auth: true,
          body: {
            content: noteContent.trim(),
          },
        }
      );

      setNotes((currentNotes) => [response.note, ...currentNotes]);
      setNoteContent("");
      setSuccessMessage("Nota creada correctamente.");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("No se pudo crear la nota.");
      }
    } finally {
      setIsCreatingNote(false);
    }
  }

  // Borra una nota interna.
  async function handleDeleteNote(noteId: number) {
    const confirmed = window.confirm("¿Seguro que querés borrar esta nota?");

    if (!confirmed) {
      return;
    }

    try {
      setError("");
      setSuccessMessage("");

      await apiRequest<DeleteNoteResponse>(`/notes/${noteId}`, {
        method: "DELETE",
        auth: true,
      });

      setNotes((currentNotes) =>
        currentNotes.filter((note) => note.id !== noteId)
      );

      setSuccessMessage("Nota eliminada correctamente.");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("No se pudo borrar la nota.");
      }
    }
  }

  // Borra el lead completo.
  async function handleDeleteLead() {
    if (!leadId) {
      return;
    }

    const confirmed = window.confirm(
      "¿Seguro que querés borrar este lead? Esta acción también borra sus notas."
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");
      setSuccessMessage("");
      setIsDeletingLead(true);

      await apiRequest<DeleteLeadResponse>(`/leads/${leadId}`, {
        method: "DELETE",
        auth: true,
      });

      navigate("/leads");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("No se pudo borrar el lead.");
      }
    } finally {
      setIsDeletingLead(false);
    }
  }

  if (isLoading) {
    return (
      <div className="crm-page lead-detail-page">
        <div className="lead-panel lead-empty-state" role="status">
          Cargando detalle del lead...
        </div>
      </div>
    );
  }

  if (error && !lead) {
    return (
      <div className="crm-page lead-detail-page">
        <article className="lead-panel lead-empty-state" role="alert">
          <h1>No se pudo cargar el lead</h1>
          <p>{error}</p>
          <Link className="lead-back-link" to="/leads"><LeadArrow back />Volver a leads</Link>
        </article>
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="crm-page lead-detail-page">
        <article className="lead-panel lead-empty-state">
          <h1>Lead no encontrado.</h1>
          <Link className="lead-back-link" to="/leads"><LeadArrow back />Volver a leads</Link>
        </article>
      </div>
    );
  }

  return (
    <div className="crm-page lead-detail-page">
      <header className="lead-detail-heading">
        <Link className="lead-back-link" to="/leads"><LeadArrow back />Volver</Link>
        <div className="lead-page-heading">
          <div className="lead-title-group">
            <h1>{lead.name}</h1>
            <LeadStatusBadge status={lead.status} />
          </div>
          <button
            className="danger-button crm-button"
            disabled={isDeletingLead}
            onClick={handleDeleteLead}
          >
            {isDeletingLead ? "Borrando..." : "Borrar lead"}
          </button>
        </div>
      </header>

      {error && <div className="error-box lead-feedback" role="alert">{error}</div>}
      {successMessage && <div className="success-box lead-feedback" role="status">{successMessage}</div>}

      <div className="lead-detail-grid">
        <div className="lead-detail-main">
          <LeadPanel id="lead-information-title" title="Datos del lead">
            <dl className="lead-information">
              <div><dt>Email</dt><dd>{lead.email}</dd></div>
              <div><dt>Teléfono</dt><dd>{lead.phone || "Sin teléfono"}</dd></div>
              <div><dt>Origen</dt><dd>{getSourceLabel(lead.source)}</dd></div>
              <div><dt>Cliente</dt><dd>{lead.client?.name ?? "Sin cliente asociado"}</dd></div>
              <div>
                <dt>Creado</dt>
                <dd><time dateTime={lead.createdAt}>{formatDateTime(lead.createdAt)}</time></dd>
              </div>
              <div>
                <dt>Actualizado</dt>
                <dd><time dateTime={lead.updatedAt}>{formatDateTime(lead.updatedAt)}</time></dd>
              </div>
            </dl>
            <section className="lead-message" aria-labelledby="lead-message-title">
              <h3 id="lead-message-title">Mensaje</h3>
              <p>{lead.message}</p>
            </section>
          </LeadPanel>

          <LeadPanel id="lead-notes-title" title="Notas internas">
            <form className="lead-note-form" onSubmit={handleCreateNote}>
              <label htmlFor="lead-note-content">Nueva nota</label>
              <textarea
                id="lead-note-content"
                aria-required="true"
                placeholder="Escribí una nota interna sobre este lead..."
                value={noteContent}
                onChange={(event) => setNoteContent(event.target.value)}
              />
              <div className="lead-note-actions">
                <button
                  className="primary-button crm-button"
                  disabled={isCreatingNote || !noteContent.trim()}
                >
                  {isCreatingNote ? "Creando..." : "Crear nota"}
                </button>
              </div>
            </form>

            {notes.length === 0 ? (
              <p className="lead-notes-empty">Este lead todavía no tiene notas.</p>
            ) : (
              <ol className="lead-timeline">
                {notes.map((note) => (
                  <li key={note.id}>
                    <article className="lead-note">
                      <div className="lead-note-body">
                        <p>{note.content}</p>
                        <div className="lead-note-meta">
                          <span>{note.user?.name ?? "Usuario desconocido"}</span>
                          <span aria-hidden="true">·</span>
                          <time dateTime={note.createdAt}>{formatDateTime(note.createdAt)}</time>
                        </div>
                      </div>
                      <button
                        className="text-danger-button crm-button lead-note-delete"
                        onClick={() => handleDeleteNote(note.id)}
                      >
                        Borrar
                      </button>
                    </article>
                  </li>
                ))}
              </ol>
            )}
          </LeadPanel>
        </div>

        <aside className="lead-actions" aria-label="Acciones del lead">
          <LeadPanel id="lead-status-title" title="Cambiar estado">
            <form className="lead-action-form" onSubmit={handleUpdateStatus}>
              <label>
                Estado
                <select
                  value={selectedStatus}
                  aria-required="true"
                  onChange={(event) => setSelectedStatus(event.target.value as LeadStatus)}
                >
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>{getStatusLabel(status)}</option>
                  ))}
                </select>
              </label>
              <button className="primary-button crm-button" disabled={isSavingStatus}>
                {isSavingStatus ? "Guardando..." : "Guardar estado"}
              </button>
            </form>
          </LeadPanel>

          <LeadPanel id="lead-client-title" title="Asociar cliente">
            <form className="lead-action-form" onSubmit={handleUpdateClient}>
              <label>
                Cliente
                <select
                  value={selectedClientId}
                  onChange={(event) => setSelectedClientId(event.target.value)}
                >
                  <option value="">Sin cliente</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>{client.name}</option>
                  ))}
                </select>
              </label>
              <button className="primary-button crm-button" disabled={isSavingClient}>
                {isSavingClient ? "Guardando..." : "Guardar cliente"}
              </button>
            </form>
          </LeadPanel>
        </aside>
      </div>
    </div>
  );
}
