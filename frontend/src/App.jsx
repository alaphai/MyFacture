
import { useEffect, useState } from "react";

import {
  LayoutDashboard,
  Users,
  Package,
  FileText,
  ClipboardList,
  CreditCard,
  ChartNoAxesCombined,
  Settings as SettingsIcon,
  Bell,
  Search,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Menu
} from "lucide-react";

import Auth from "./components/Auth.jsx";
import Clients from "./components/Clients.jsx";
import Invoices from "./components/Invoices.jsx";
import Products from "./components/Products.jsx";
import Quotes from "./components/Quotes.jsx";
import Payments from "./components/Payments.jsx";
import Reports from "./components/Reports.jsx";
import Settings from "./components/Settings.jsx";

// NAVIGATION PRINCIPALE
const nav = [
  ["Tableau de bord", LayoutDashboard],
  ["Clients", Users],
  ["Produits & services", Package],
  ["Factures", FileText],
  ["Devis", ClipboardList],
  ["Paiements", CreditCard],
  ["Rapports", ChartNoAxesCombined],
  ["Paramètres", SettingsIcon]
];

// FACTURES DE DÉMONSTRATION
const recent = [
  {
    id: "FAC-2026-001",
    client: "Studio Nova",
    date: "22 déc. 2026",
    amount: "1 250,00 dt",
    status: "Payée"
  },
  {
    id: "FAC-2026-002",
    client: "M. Karim Ben Ali",
    date: "21 déc. 2026",
    amount: "480,00 dt",
    status: "En attente"
  },
  {
    id: "FAC-2026-003",
    client: "Atlas Consulting",
    date: "18 déc. 2026",
    amount: "2 840,00 dt",
    status: "En retard"
  },
  {
    id: "FAC-2026-004",
    client: "Digital House",
    date: "16 déc. 2026",
    amount: "760,00 dt",
    status: "Payée"
  }
];

// INITIALES UTILISATEUR
function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join("") || "MF";
}

// COMPOSANT PRINCIPAL
function App() {
  // RÉCUPÉRATION DE LA SESSION
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem("myfacture_token");
    const savedUser = localStorage.getItem("myfacture_user");

    if (!token || !savedUser) {
      return null;
    }

    try {
      return JSON.parse(savedUser);
    } catch {
      localStorage.removeItem("myfacture_token");
      localStorage.removeItem("myfacture_user");
      return null;
    }
  });

  const [active, setActive] = useState("Tableau de bord");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [apiStatus, setApiStatus] = useState("Vérification…");

  // VÉRIFICATION DU BACKEND
  useEffect(() => {
    fetch(
      `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/health`
    )
      .then(response => {
        if (!response.ok) {
          throw new Error("API indisponible");
        }

        return response.json();
      })
      .then(() => setApiStatus("API connectée"))
      .catch(() => setApiStatus("API hors ligne"));
  }, []);

  // CONNEXION
  function handleLogin(userData) {
    setUser(userData);
    setActive("Tableau de bord");
  }

  // DÉCONNEXION
  function handleLogout() {
    localStorage.removeItem("myfacture_token");
    localStorage.removeItem("myfacture_user");

    setUser(null);
    setActive("Tableau de bord");
    setMobileOpen(false);
  }

  // SI AUCUN UTILISATEUR N'EST CONNECTÉ
  if (!user) {
    return <Auth onLogin={handleLogin} />;
  }

  return (
    <div className="app-shell">

      {/* SIDEBAR */}
      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>

        <div className="brand">
          <div className="brand-mark">M</div>

          <span>
            My<span>Facture</span>
          </span>
        </div>

        <div className="workspace-label">
          ESPACE PERSONNEL
        </div>

        <nav>
          {nav.map(([label, Icon]) => (
            <button
              key={label}
              className={`nav-link ${
                active === label ? "active" : ""
              }`}
              onClick={() => {
                setActive(label);
                setMobileOpen(false);
              }}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">

          <div className="help-card">
            <div className="help-icon">✦</div>

            <b>Besoin d'aide ?</b>

            <p>
              Retrouvez les conseils pour bien gérer votre facturation.
            </p>

            <button
              onClick={() =>
                alert("Centre d'aide : bientôt disponible.")
              }
            >
              Centre d'aide
            </button>
          </div>

          {/* PROFIL UTILISATEUR */}
          <div className="profile">

            <div className="avatar">
              {getInitials(user.name)}
            </div>

            <div className="profile-info">
              <b>{user.name}</b>
              <small>{user.email}</small>
            </div>

            <button
              type="button"
              className="logout-button"
              onClick={handleLogout}
              title="Se déconnecter"
            >
              Déconnexion
            </button>

          </div>

        </div>
      </aside>

      {/* FOND DU MENU MOBILE */}
      {mobileOpen && (
        <button
          className="scrim"
          onClick={() => setMobileOpen(false)}
          aria-label="Fermer le menu"
        />
      )}

      {/* CONTENU PRINCIPAL */}
      <main className="main-area">

        {/* BARRE SUPÉRIEURE */}
        <header className="topbar">

          <button
            className="mobile-menu"
            onClick={() => setMobileOpen(true)}
            aria-label="Ouvrir le menu"
          >
            <Menu />
          </button>

          <div className="breadcrumb">
            Espace de travail
            <span>/</span>
            <b>{active}</b>
          </div>

          <div className="top-actions">

            <div className="search-box">
              <Search size={16} />
              <input placeholder="Rechercher…" />
            </div>

            <button
              className="icon-button"
              aria-label="Notifications"
            >
              <Bell size={19} />
              <i />
            </button>

            <div className="top-avatar">
              {getInitials(user.name)}
            </div>

          </div>
        </header>

        {/* CONTENU DES MODULES */}
        <div className="content">

          {active === "Clients" && <Clients />}

          {active === "Produits & services" && <Products />}

          {active === "Factures" && <Invoices />}

          {active === "Devis" && <Quotes />}

          {active === "Paiements" && <Payments />}

          {active === "Rapports" && <Reports />}

          {active === "Paramètres" && <Settings />}

          {/* TABLEAU DE BORD */}
          {active === "Tableau de bord" && (
            <>

              <div className="welcome-row">

                <div>
                  <div className="eyebrow">
                    ESPACE PERSONNEL
                  </div>

                  <h1>
                    Bonjour, {user.name} !
                  </h1>

                  <p>
                    Voici un aperçu de votre activité financière.
                  </p>
                </div>

                <button
                  className="primary-button"
                  onClick={() => setActive("Factures")}
                >
                  <Plus size={18} />
                  Nouvelle facture
                </button>

              </div>

              {/* ÉTAT DE L'API */}
              <div className="notice">
                <span className="notice-dot" />

                MyFacture — Votre espace de gestion de facturation.

                <small>{apiStatus}</small>
              </div>

              {/* STATISTIQUES */}
              <section className="stats-grid">

                <Stat
                  title="Chiffre d'affaires"
                  value="12 840,00 dt"
                  change="+12,8 %"
                  up
                  note="vs. période précédente"
                  icon="dt"
                />

                <Stat
                  title="Montant encaissé"
                  value="9 620,00 dt"
                  change="+8,2 %"
                  up
                  note="vs. période précédente"
                  icon="↗"
                />

                <Stat
                  title="En attente"
                  value="2 140,00 dt"
                  change="3 factures"
                  note="À suivre"
                  icon="◷"
                />

                <Stat
                  title="Factures en retard"
                  value="1 080,00 dt"
                  change="2 factures"
                  down
                  note="Nécessitent une relance"
                  icon="!"
                />

              </section>

              {/* GRAPHIQUES */}
              <section className="panel-grid">

                <div className="panel chart-panel">

                  <div className="panel-heading">

                    <div>
                      <h2>Évolution des revenus</h2>
                      <p>Suivi de votre chiffre d'affaires</p>
                    </div>

                    <select defaultValue="6">
                      <option value="6">6 derniers mois</option>
                      <option value="12">12 derniers mois</option>
                    </select>

                  </div>

                  <div className="chart-summary">
                    <strong>12 840,00 dt</strong>

                    <span>
                      <ArrowUpRight size={15} />
                      12,8 %
                    </span>
                  </div>

                  <div className="chart">

                    <div className="y-labels">
                      <span>4k</span>
                      <span>3k</span>
                      <span>2k</span>
                      <span>1k</span>
                      <span>0</span>
                    </div>

                    <div className="chart-area">

                      <div className="grid-lines">
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                      </div>

                      <div className="bars">

                        {[42, 58, 48, 76, 64, 91].map((value, index) => (
                          <div className="bar-wrap" key={index}>

                            <div
                              className="bar"
                              style={{ height: `${value}%` }}
                            />

                            <small>
                              {["Juil", "Août", "Sept", "Oct", "Nov", "Déc"][index]}
                            </small>

                          </div>
                        ))}

                      </div>
                    </div>
                  </div>
                </div>

                {/* RÉPARTITION DES FACTURES */}
                <div className="panel summary-panel">

                  <div className="panel-heading">

                    <div>
                      <h2>État des factures</h2>
                      <p>Répartition actuelle</p>
                    </div>

                    <button className="more-button">
                      ···
                    </button>

                  </div>

                  <div className="donut-wrap">
                    <div className="donut">

                      <div>
                        <b>24</b>
                        <small>Factures</small>
                      </div>

                    </div>
                  </div>

                  <div className="legend">
                    <Legend color="#20a477" label="Payées" value="16" />
                    <Legend color="#e7a63b" label="En attente" value="5" />
                    <Legend color="#e36c6c" label="En retard" value="3" />
                  </div>

                </div>
              </section>

              {/* FACTURES RÉCENTES */}
              <section className="panel invoices-panel">

                <div className="panel-heading">

                  <div>
                    <h2>Factures récentes</h2>
                    <p>Consultez les dernières factures créées</p>
                  </div>

                  <button
                    className="text-button"
                    onClick={() => setActive("Factures")}
                  >
                    Voir toutes les factures
                    <ArrowUpRight size={15} />
                  </button>

                </div>

                <div className="table-wrap">

                  <table>

                    <thead>
                      <tr>
                        <th>NUMÉRO</th>
                        <th>CLIENT</th>
                        <th>DATE</th>
                        <th>MONTANT</th>
                        <th>STATUT</th>
                        <th></th>
                      </tr>
                    </thead>

                    <tbody>
                      {recent.map(row => (
                        <tr key={row.id}>

                          <td className="invoice-id">
                            {row.id}
                          </td>

                          <td>{row.client}</td>

                          <td>{row.date}</td>

                          <td className="amount">
                            {row.amount}
                          </td>

                          <td>
                            <span
                              className={`status ${
                                row.status === "Payée"
                                  ? "paid"
                                  : row.status === "En retard"
                                    ? "late"
                                    : "pending"
                              }`}
                            >
                              {row.status}
                            </span>
                          </td>

                          <td>
                            <button className="row-more">
                              ···
                            </button>
                          </td>

                        </tr>
                      ))}
                    </tbody>

                  </table>

                </div>
              </section>

              {/* PIED DE PAGE */}
              <footer>
                <span>© 2026 MyFacture</span>
                <span>Gestion simple, décisions éclairées.</span>
                <span className="api-state">{apiStatus}</span>
              </footer>

            </>
          )}

        </div>
      </main>
    </div>
  );
}

// COMPOSANT STATISTIQUE
function Stat({ title, value, change, up, down, note, icon }) {
  return (
    <div className="stat-card">

      <div className="stat-top">
        <span>{title}</span>
        <div className="stat-icon">{icon}</div>
      </div>

      <strong>{value}</strong>

      <div className="stat-bottom">

        {up && <ArrowUpRight size={15} />}
        {down && <ArrowDownRight size={15} />}

        <b className={down ? "negative" : up ? "positive" : ""}>
          {change}
        </b>

        <small>{note}</small>

      </div>
    </div>
  );
}

// COMPOSANT LÉGENDE
function Legend({ color, label, value }) {
  return (
    <div className="legend-row">

      <i style={{ background: color }} />

      <span>{label}</span>

      <b>{value}</b>

    </div>
  );
}

export default App;
