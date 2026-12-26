
import { useState } from "react";
import { loginUser, registerUser } from "../services/api";

export default function Auth({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (password.length < 10) {
      setError("Le mot de passe doit contenir au moins 10 caractères.");
      return;
    }

    setLoading(true);

    try {
      if (isRegister) {
        await registerUser(name, email, password);
        setIsRegister(false);
        setPassword("");
        setError("Compte créé ! Connectez-vous maintenant.");
      } else {
        const data = await loginUser(email, password);

        localStorage.setItem("myfacture_token", data.token);
        localStorage.setItem("myfacture_user", JSON.stringify(data.user));

        onLogin(data.user);
      }
    } catch (err) {
      setError(err.message || "Une erreur est survenue.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-mark">M</div>
          <span>My<span>Facture</span></span>
        </div>

        <div className="auth-heading">
          <span className="eyebrow">
            ESPACE PERSONNEL
          </span>

          <h1>
            {isRegister ? "Créer un compte" : "Bon retour !"}
          </h1>

          <p>
            {isRegister
              ? "Créez votre compte pour gérer votre facturation."
              : "Connectez-vous pour accéder à votre espace de gestion."}
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <div className="auth-field">
              <label>Nom complet</label>
              <input
                type="text"
                placeholder="Votre nom"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="auth-field">
            <label>Adresse e-mail</label>
            <input
              type="email"
              placeholder="exemple@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label>Mot de passe</label>
            <input
              type="password"
              placeholder="10 caractères minimum"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={10}
              required
            />
          </div>

          {error && (
            <div className="auth-message" role="alert">
              {error}
            </div>
          )}

          <button
            className="auth-submit"
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Veuillez patienter..."
              : isRegister
                ? "Créer mon compte"
                : "Se connecter"}
          </button>
        </form>

        <div className="auth-switch">
          {isRegister
            ? "Vous avez déjà un compte ?"
            : "Vous n'avez pas encore de compte ?"}

          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setError("");
              setPassword("");
            }}
          >
            {isRegister ? "Se connecter" : "Créer un compte"}
          </button>
        </div>

        <div className="auth-footer">
          © 2026 MyFacture — Gestion de facturation
        </div>
      </div>
    </div>
  );
}
