import { useState } from "react";
import type { SyntheticEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router";

import { PublicBrand, BrandPattern } from "../components/public/PublicIdentity";
import { PendingSpinner, SlowConnectionNotice } from "../components/public/PendingFeedback";
import { usePendingNotice } from "../hooks/usePendingNotice";
import { ApiError } from "../lib/api";
import { useAuth } from "../hooks/useAuth";

// Página de login.
// Se conecta con POST /auth/login del backend.
export function LoginPage() {
  const navigate = useNavigate();
  const { isAuthenticated, login } = useAuth();

  const [email, setEmail] = useState("usuario@test.com");
  const [password, setPassword] = useState("contra123");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const pendingNotice = usePendingNotice();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setIsSubmitting(true);
    pendingNotice.start();

    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("No se pudo iniciar sesión. Revisá los datos e intentá nuevamente.");
      }
    } finally {
      pendingNotice.finish();
      setIsSubmitting(false);
    }
  }

  return (
    <main className="public-surface public-login">
      <aside className="login-editorial" aria-label="Acerca de ClientFlow">
        <PublicBrand />
        <div className="login-story">
          <h2>Gestioná tus leads y clientes.</h2>
          <p>Revisá las consultas recibidas, actualizá su estado y guardá notas internas.</p>
          <BrandPattern />
        </div>
      </aside>

      <section className="login-form-zone" aria-labelledby="login-title">
        <div className="login-form-content">
          <header className="public-form-heading">
            <h1 id="login-title">Iniciar sesión</h1>
            <p>Ingresá para acceder a ClientFlow.</p>
          </header>
          <form className="public-form" onSubmit={handleSubmit}>
            <label>
              Email
              <input type="email" aria-required="true" value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            <label>
              Contraseña
              <input type="password" aria-required="true" value={password} onChange={(event) => setPassword(event.target.value)} />
            </label>
            {error && <div className="error-box public-feedback" role="alert">{error}</div>}
            <button className="primary-button public-submit" disabled={isSubmitting}>
              {isSubmitting ? <><PendingSpinner />Ingresando...</> : "Iniciar sesión"}
            </button>
            <SlowConnectionNotice visible={isSubmitting && pendingNotice.visible} />
          </form>
          <div className="public-demo">
            <small>Demo local: <span>usuario@test.com / contra123</span></small>
          </div>
          <Link className="public-link login-public-access" to="/public-lead">Probar formulario público<span aria-hidden="true">→</span></Link>
        </div>
      </section>
    </main>
  );
}
