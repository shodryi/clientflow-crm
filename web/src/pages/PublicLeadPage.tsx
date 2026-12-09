import { useState } from "react";
import type { SyntheticEvent } from "react";
import { Link } from "react-router";

import { PublicBrand, BrandPattern } from "../components/public/PublicIdentity";
import { PendingSpinner, SlowConnectionNotice } from "../components/public/PendingFeedback";
import { usePendingNotice } from "../hooks/usePendingNotice";
import { useAuth } from "../hooks/useAuth";
import { ApiError, apiRequest } from "../lib/api";
import type { Lead } from "../types/lead";

// Body que vamos a enviar a POST /leads/public.
// phone y source son opcionales porque el backend también los acepta como opcionales.
type CreatePublicLeadBody = {
  name: string;
  email: string;
  phone?: string;
  message: string;
  source?: string;
};

// Respuesta esperada de POST /leads/public.
type CreatePublicLeadResponse = {
  message: string;
  lead: Lead;
};

// Página pública para crear leads.
// Simula el formulario de contacto de una landing page.
export function PublicLeadPage() {
  const { isAuthenticated } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [source, setSource] = useState("website");
  const [message, setMessage] = useState("");

  const [createdLead, setCreatedLead] = useState<Lead | null>(null);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const pendingNotice = usePendingNotice();

  // Limpia el formulario después de crear un lead.
  function clearForm(): void {
    setName("");
    setEmail("");
    setPhone("");
    setSource("website");
    setMessage("");
  }

  // Crea un lead público usando POST /leads/public.
  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setError("");
      setCreatedLead(null);
      setIsSubmitting(true);
      pendingNotice.start();

      // Armamos el body base con los campos obligatorios.
      const body: CreatePublicLeadBody = {
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
      };

      // Agregamos phone solo si tiene contenido.
      if (phone.trim()) {
        body.phone = phone.trim();
      }

      // Agregamos source solo si tiene contenido.
      if (source.trim()) {
        body.source = source.trim();
      }

      const response = await apiRequest<CreatePublicLeadResponse>(
        "/leads/public",
        {
          method: "POST",
          body,
        }
      );

      setCreatedLead(response.lead);
      clearForm();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("No se pudo enviar la consulta. Intentá nuevamente.");
      }
    } finally {
      pendingNotice.finish();
      setIsSubmitting(false);
    }
  }

  return (
    <div className="public-surface public-consultation">
      <header className="public-topbar">
        <PublicBrand />
        {isAuthenticated ? (
          <Link className="public-link" to="/dashboard">Volver al dashboard</Link>
        ) : (
          <Link className="public-link" to="/login">Ir al inicio de sesión</Link>
        )}
      </header>
      <main className="consultation-layout">
        <section className="consultation-intro" aria-labelledby="consultation-title">
          <p className="public-section-label">Formulario público</p>
          <h1 id="consultation-title">Enviá una consulta.</h1>
          <p>Completá el formulario para probar cómo se registra una consulta en ClientFlow. Podés verla después desde el panel de leads.</p>
          <BrandPattern />
        </section>
        <section className="consultation-form-zone" aria-label="Enviar una consulta">
          {error && <div className="error-box public-feedback" role="alert">{error}</div>}

          {createdLead && (
            <div className="success-box public-feedback" role="status">
              <strong>Consulta enviada correctamente.</strong>
              <p>
                Gracias, {createdLead.name}. Recibimos tu mensaje y será revisado desde
                el panel interno de ClientFlow.
              </p>

              {isAuthenticated && (
                <Link className="public-link" to={`/leads/${createdLead.id}`}>
                  Ver detalle del lead
                </Link>
              )}
            </div>
          )}

          <form className="public-form consultation-form" onSubmit={handleSubmit}>
            <div className="public-field-row">
              <label>
                Nombre *
                <input
                  value={name}
                  aria-required="true"
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Ej: Ana López"
                />
              </label>
              <label>
                Email *
                <input
                  type="email"
                  aria-required="true"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="ana@email.com"
                />
              </label>
            </div>
            <div className="public-field-row">
              <label>
                Teléfono
                <input
                  inputMode="tel"
                  value={phone}
                  onChange={(event) =>
                    setPhone(event.target.value.replace(/[^0-9+\s().-]/g, ""))
                  }
                  placeholder="+54 11 1234-5678"
                />
              </label>
              <label>
                Origen
                <select
                  value={source}
                  onChange={(event) => setSource(event.target.value)}
                >
                  <option value="website">Sitio web</option>
                  <option value="landing-page">Landing page</option>
                  <option value="instagram">Instagram</option>
                  <option value="linkedin">LinkedIn</option>
                  <option value="ads">Anuncios</option>
                  <option value="referral">Referido</option>
                </select>
              </label>
            </div>
            <label>
              Mensaje *
              <textarea
                value={message}
                aria-required="true"
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Contame qué necesitás..."
              />
            </label>

            <div className="public-form-actions">
              <button
                className="primary-button public-submit"
                disabled={isSubmitting || !name.trim() || !email.trim() || !message.trim()}
              >
                {isSubmitting ? <><PendingSpinner />Enviando...</> : "Enviar consulta"}
              </button>
            </div>
            <SlowConnectionNotice visible={isSubmitting && pendingNotice.visible} consultation />
          </form>
        </section>
      </main>
    </div>
  );
}
