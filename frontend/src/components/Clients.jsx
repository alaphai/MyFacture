
import { useEffect, useMemo, useState } from "react";
import { Users, Plus, Search, RefreshCw, X, Building2, UserRound } from "lucide-react";
import { getClients, createClient } from "../services/api.js";

function Clients() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    type: "individual",
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    country: "",
    taxId: ""
  });

  async function loadClients() {
    setLoading(true);
    setError("");

    try {
      const data = await getClients();
      setClients(data);
    } catch (err) {
      setError(err.message || "Impossible de charger les clients.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadClients();
  }, []);

  const filteredClients = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return clients;

    return clients.filter(client =>
      [
        client.name,
        client.email,
        client.phone,
        client.city,
        client.country
      ].some(value => value?.toLowerCase().includes(term))
    );
  }, [clients, search]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm(previous => ({
      ...previous,
      [name]: value
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Le nom du client est obligatoire.");
      return;
    }

    setSaving(true);

    try {
      await createClient({
        ...form,
        name: form.name.trim()
      });

      setForm({
        type: "individual",
        name: "",
        email: "",
        phone: "",
        address: "",
        city: "",
        country: "",
        taxId: ""
      });

      setShowForm(false);
      setSuccess("Client ajouté avec succès.");

      await loadClients();
    } catch (err) {
      setError(err.message || "Erreur lors de l'ajout du client.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="clients-page">
      <div className="clients-heading">
        <div>
          <div className="eyebrow">GESTION COMMERCIALE</div>
          <h1>Mes clients</h1>
          <p>Gérez les informations de vos clients.</p>
        </div>

        <button
          className="primary-button"
          onClick={() => {
            setShowForm(!showForm);
            setError("");
            setSuccess("");
          }}
        >
          {showForm ? <X size={17} /> : <Plus size={17} />}
          {showForm ? "Fermer" : "Nouveau client"}
        </button>
      </div>

      <div className="clients-stats">
        <div className="client-stat-card">
          <div className="client-stat-icon">
            <Users size={20} />
          </div>
          <div>
            <small>Total des clients</small>
            <strong>{clients.length}</strong>
          </div>
        </div>
      </div>

      {error && <div className="client-alert error">{error}</div>}
      {success && <div className="client-alert success">{success}</div>}

      {showForm && (
        <section className="panel client-form-panel">
          <div className="panel-heading">
            <div>
              <h2>Ajouter un client</h2>
              <p>Renseignez les informations du nouveau client.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="client-form-grid">
              <div className="client-field full">
                <label>Type de client</label>
                <select
                  name="type"
                  value={form.type}
                  onChange={handleChange}
                >
                  <option value="individual">Particulier</option>
                  <option value="business">Entreprise</option>
                </select>
              </div>

              <div className="client-field">
                <label>
                  {form.type === "business" ? "Nom de l'entreprise *" : "Nom complet *"}
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Nom du client"
                  required
                  maxLength={160}
                />
              </div>

              <div className="client-field">
                <label>Adresse e-mail</label>
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="client@exemple.com"
                />
              </div>

              <div className="client-field">
                <label>Téléphone</label>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="+216 ..."
                />
              </div>

              <div className="client-field">
                <label>Identifiant fiscal</label>
                <input
                  name="taxId"
                  value={form.taxId}
                  onChange={handleChange}
                  placeholder="Matricule fiscal"
                />
              </div>

              <div className="client-field full">
                <label>Adresse</label>
                <input
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="Rue et numéro"
                />
              </div>

              <div className="client-field">
                <label>Ville</label>
                <input
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  placeholder="Ville"
                />
              </div>

              <div className="client-field">
                <label>Pays</label>
                <input
                  name="country"
                  value={form.country}
                  onChange={handleChange}
                  placeholder="Pays"
                />
              </div>
            </div>

            <div className="client-form-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setShowForm(false)}
              >
                Annuler
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving ? "Enregistrement..." : "Enregistrer le client"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="panel clients-list-panel">
        <div className="clients-toolbar">
          <div>
            <h2>Liste des clients</h2>
            <p>{filteredClients.length} client(s) affiché(s)</p>
          </div>

          <div className="clients-actions">
            <div className="clients-search">
              <Search size={16} />
              <input
                value={search}
                onChange={event => setSearch(event.target.value)}
                placeholder="Rechercher un client..."
              />
            </div>

            <button
              className="refresh-button"
              onClick={loadClients}
              title="Actualiser"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="clients-empty">Chargement des clients...</div>
        ) : filteredClients.length === 0 ? (
          <div className="clients-empty">
            <Users size={34} />
            <strong>
              {search ? "Aucun résultat" : "Aucun client enregistré"}
            </strong>
            <span>
              {search
                ? "Essayez une autre recherche."
                : "Ajoutez votre premier client pour commencer."}
            </span>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="clients-table">
              <thead>
                <tr>
                  <th>CLIENT</th>
                  <th>TYPE</th>
                  <th>E-MAIL</th>
                  <th>TÉLÉPHONE</th>
                  <th>VILLE</th>
                  <th>PAYS</th>
                </tr>
              </thead>

              <tbody>
                {filteredClients.map(client => (
                  <tr key={client._id}>
                    <td>
                      <div className="client-name-cell">
                        <div className="client-avatar">
                          {client.name?.charAt(0).toUpperCase()}
                        </div>
                        <strong>{client.name}</strong>
                      </div>
                    </td>

                    <td>
                      <span className="client-type">
                        {client.type === "business" ? (
                          <><Building2 size={13} /> Entreprise</>
                        ) : (
                          <><UserRound size={13} /> Particulier</>
                        )}
                      </span>
                    </td>

                    <td>{client.email || "—"}</td>
                    <td>{client.phone || "—"}</td>
                    <td>{client.city || "—"}</td>
                    <td>{client.country || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default Clients;
