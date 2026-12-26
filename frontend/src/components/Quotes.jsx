
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  X,
  FileText,
  Trash2,
  Eye,
  Download
} from "lucide-react";

import { apiRequest, getClients } from "../services/api.js";

const emptyItem = {
  description: "",
  quantity: 1,
  unitPrice: 0,
  taxRate: 19
};

const emptyForm = {
  client: "",
  issueDate: new Date().toISOString().slice(0, 10),
  validUntil: "",
  currency: "TND",
  items: [{ ...emptyItem }],
  notes: ""
};

const statusLabels = {
  draft: "Brouillon",
  sent: "Envoyé",
  accepted: "Accepté",
  rejected: "Refusé",
  expired: "Expiré"
};

function formatMoney(value, currency = "TND") {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency
  }).format(Number(value || 0));
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("fr-FR");
}

export default function Quotes() {
  const [quotes, setQuotes] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // CHARGER LES DONNÉES
  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [quotesData, clientsData] = await Promise.all([
        apiRequest("/quotes"),
        getClients()
      ]);

      setQuotes(Array.isArray(quotesData) ? quotesData : []);
      setClients(Array.isArray(clientsData) ? clientsData : []);
    } catch (err) {
      setError(err.message || "Impossible de charger les devis.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // MODIFIER UN CHAMP
  function updateField(field, value) {
    setForm(previous => ({
      ...previous,
      [field]: value
    }));
  }

  // MODIFIER UNE PRESTATION
  function updateItem(index, field, value) {
    setForm(previous => ({
      ...previous,
      items: previous.items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    }));
  }

  // AJOUTER UNE PRESTATION
  function addItem() {
    setForm(previous => ({
      ...previous,
      items: [...previous.items, { ...emptyItem }]
    }));
  }

  // SUPPRIMER UNE PRESTATION
  function removeItem(index) {
    setForm(previous => ({
      ...previous,
      items: previous.items.filter((_, i) => i !== index)
    }));
  }

  // CALCULS
  const subtotal = useMemo(() => {
    return form.items.reduce(
      (sum, item) =>
        sum + Number(item.quantity || 0) * Number(item.unitPrice || 0),
      0
    );
  }, [form.items]);

  const taxTotal = useMemo(() => {
    return form.items.reduce(
      (sum, item) =>
        sum +
        Number(item.quantity || 0) *
          Number(item.unitPrice || 0) *
          Number(item.taxRate || 0) / 100,
      0
    );
  }, [form.items]);

  const total = subtotal + taxTotal;

  // RECHERCHE
  const filteredQuotes = useMemo(() => {
    const term = search.toLowerCase().trim();

    return quotes.filter(quote =>
      `${quote.number} ${quote.client?.name || ""} ${statusLabels[quote.status] || ""}`
        .toLowerCase()
        .includes(term)
    );
  }, [quotes, search]);

  // CRÉER UN DEVIS
  async function createQuote(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.client) {
      setError("Sélectionne un client.");
      return;
    }

    if (!form.items.length) {
      setError("Ajoute au moins une prestation.");
      return;
    }

    if (
      form.items.some(
        item =>
          !item.description.trim() ||
          !Number.isFinite(Number(item.quantity)) ||
          Number(item.quantity) <= 0 ||
          !Number.isFinite(Number(item.unitPrice)) ||
          Number(item.unitPrice) < 0 ||
          !Number.isFinite(Number(item.taxRate)) ||
          Number(item.taxRate) < 0 ||
          Number(item.taxRate) > 100
      )
    ) {
      setError("Vérifie les informations des prestations.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        ...form,
        items: form.items.map(item => ({
          description: item.description,
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),
          taxRate: Number(item.taxRate)
        }))
      };

      const created = await apiRequest("/quotes", {
        method: "POST",
        body: JSON.stringify(payload)
      });

      setQuotes(previous => [created, ...previous]);

      setForm({
        ...emptyForm,
        items: [{ ...emptyItem }]
      });

      setShowForm(false);
      setSuccess("Devis créé avec succès.");
    } catch (err) {
      setError(err.message || "Impossible de créer le devis.");
    } finally {
      setSaving(false);
    }
  }

  // MODIFIER LE STATUT
  async function updateStatus(quote, status) {
    setError("");
    setSuccess("");

    try {
      const updated = await apiRequest(
        `/quotes/${quote._id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status })
        }
      );

      setQuotes(previous =>
        previous.map(item =>
          item._id === updated._id ? updated : item
        )
      );

      setSelectedQuote(updated);
      setSuccess("Statut du devis mis à jour.");
    } catch (err) {
      setError(err.message || "Impossible de modifier le statut.");
    }
  }

  // SUPPRIMER UN DEVIS
  async function deleteQuote(quote) {
    const confirmed = window.confirm(
      `Supprimer le devis ${quote.number} ?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await apiRequest(`/quotes/${quote._id}`, {
        method: "DELETE"
      });

      setQuotes(previous =>
        previous.filter(item => item._id !== quote._id)
      );

      if (selectedQuote?._id === quote._id) {
        setSelectedQuote(null);
      }

      setSuccess("Devis supprimé avec succès.");
    } catch (err) {
      setError(err.message || "Impossible de supprimer le devis.");
    }
  }

  // TÉLÉCHARGER LE PDF
  async function downloadQuotePDF(quote) {
    if (!quote?._id) return;

    try {
      setError("");
      setSuccess("");

      const API_URL =
        import.meta.env.VITE_API_URL || "http://localhost:5000/api";

      const token = localStorage.getItem("myfacture_token");

      if (!token) {
        throw new Error("Session expirée. Connecte-toi à nouveau.");
      }

      const response = await fetch(
        `${API_URL}/quotes/${quote._id}/pdf`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        let message = "Impossible de télécharger le PDF.";

        try {
          const data = await response.json();
          message = data.message || message;
        } catch {
          // Réponse non JSON
        }

        throw new Error(message);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `${quote.number || "devis"}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      setSuccess("PDF du devis téléchargé avec succès.");
    } catch (err) {
      setError(err.message || "Erreur lors du téléchargement du PDF.");
    }
  }

  // NOUVEAU DEVIS
  function openNewQuote() {
    setForm({
      ...emptyForm,
      issueDate: new Date().toISOString().slice(0, 10),
      items: [{ ...emptyItem }]
    });

    setError("");
    setSuccess("");
    setSelectedQuote(null);
    setShowForm(true);
  }

  return (
    <section className="quotes-page">

      {/* EN-TÊTE */}
      <div className="quotes-header">
        <div>
          <h1>Gestion des devis</h1>
          <p>Créez et gérez vos propositions commerciales.</p>
        </div>

        <button
          className="quotes-primary-btn"
          onClick={openNewQuote}
        >
          <Plus size={18} />
          Nouveau devis
        </button>
      </div>

      {/* MESSAGES */}
      {error && (
        <div className="quotes-alert error">
          {error}
        </div>
      )}

      {success && (
        <div className="quotes-alert success">
          {success}
        </div>
      )}

      {/* STATISTIQUES */}
      <div className="quotes-stats">

        <div className="quotes-stat">
          <span>Total des devis</span>
          <strong>{quotes.length}</strong>
        </div>

        <div className="quotes-stat">
          <span>En attente</span>
          <strong>
            {quotes.filter(q =>
              ["draft", "sent"].includes(q.status)
            ).length}
          </strong>
        </div>

        <div className="quotes-stat">
          <span>Acceptés</span>
          <strong>
            {quotes.filter(q => q.status === "accepted").length}
          </strong>
        </div>

        <div className="quotes-stat">
          <span>Montant accepté</span>
          <strong>
            {formatMoney(
              quotes
                .filter(q => q.status === "accepted")
                .reduce(
                  (sum, q) => sum + Number(q.total || 0),
                  0
                ),
              "TND"
            )}
          </strong>
        </div>

      </div>

      {/* RECHERCHE */}
      <div className="quotes-toolbar">

        <div className="quotes-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Rechercher un devis ou un client..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <button
          className="quotes-refresh-btn"
          onClick={loadData}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Actualiser
        </button>

      </div>

      {/* TABLEAU */}
      <div className="quotes-table-container">

        {loading ? (
          <div className="quotes-empty">
            Chargement des devis...
          </div>
        ) : filteredQuotes.length === 0 ? (

          <div className="quotes-empty">
            <FileText size={38} />
            <h3>Aucun devis trouvé</h3>
            <p>Créez votre premier devis pour commencer.</p>
          </div>

        ) : (

          <table className="quotes-table">

            <thead>
              <tr>
                <th>Numéro</th>
                <th>Client</th>
                <th>Date</th>
                <th>Validité</th>
                <th>Montant TTC</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredQuotes.map(quote => (

                <tr key={quote._id}>

                  <td>
                    <strong>{quote.number}</strong>
                  </td>

                  <td>
                    {quote.client?.name || "Client supprimé"}
                  </td>

                  <td>{formatDate(quote.issueDate)}</td>
                  <td>{formatDate(quote.validUntil)}</td>

                  <td>
                    <strong>
                      {formatMoney(quote.total, quote.currency)}
                    </strong>
                  </td>

                  <td>
                    <span className={`quotes-status ${quote.status}`}>
                      {statusLabels[quote.status] || quote.status}
                    </span>
                  </td>

                  <td>
                    <div className="quotes-actions">

                      <button
                        type="button"
                        title="Voir le devis"
                        onClick={() => setSelectedQuote(quote)}
                      >
                        <Eye size={17} />
                      </button>

                      <button
                        type="button"
                        title="Télécharger le PDF"
                        onClick={() => downloadQuotePDF(quote)}
                      >
                        <Download size={17} />
                      </button>

                      <button
                        type="button"
                        title="Supprimer"
                        onClick={() => deleteQuote(quote)}
                      >
                        <Trash2 size={17} />
                      </button>

                    </div>
                  </td>

                </tr>

              ))}
            </tbody>

          </table>

        )}

      </div>

      {/* FORMULAIRE NOUVEAU DEVIS */}
      {showForm && (

        <div className="quotes-modal-overlay">

          <div className="quotes-modal">

            <div className="quotes-modal-header">
              <div>
                <h2>Nouveau devis</h2>
                <p>Renseignez les informations du devis.</p>
              </div>

              <button
                type="button"
                className="quotes-close"
                onClick={() => setShowForm(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={createQuote}>

              <div className="quotes-form-grid">

                <div className="quotes-field">
                  <label>Client *</label>

                  <select
                    value={form.client}
                    onChange={e =>
                      updateField("client", e.target.value)
                    }
                    required
                  >
                    <option value="">
                      Sélectionner un client
                    </option>

                    {clients.map(client => (
                      <option key={client._id} value={client._id}>
                        {client.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="quotes-field">
                  <label>Devise</label>

                  <select
                    value={form.currency}
                    onChange={e =>
                      updateField("currency", e.target.value)
                    }
                  >
                    <option value="TND">TND - Dinar tunisien</option>
                    <option value="EUR">EUR - Euro</option>
                    <option value="USD">USD - Dollar</option>
                    <option value="GNF">GNF - Franc guinéen</option>
                  </select>
                </div>

                <div className="quotes-field">
                  <label>Date d'émission</label>

                  <input
                    type="date"
                    value={form.issueDate}
                    onChange={e =>
                      updateField("issueDate", e.target.value)
                    }
                  />
                </div>

                <div className="quotes-field">
                  <label>Date de validité</label>

                  <input
                    type="date"
                    value={form.validUntil}
                    onChange={e =>
                      updateField("validUntil", e.target.value)
                    }
                  />
                </div>

              </div>

              {/* PRESTATIONS */}
              <div className="quotes-items-header">
                <h3>Produits et prestations</h3>

                <button
                  type="button"
                  className="quotes-add-item"
                  onClick={addItem}
                >
                  <Plus size={16} />
                  Ajouter une ligne
                </button>
              </div>

              {form.items.map((item, index) => (

                <div className="quotes-item-row" key={index}>

                  <div className="quotes-field item-description">
                    <label>Désignation</label>

                    <input
                      type="text"
                      placeholder="Ex : Création site web"
                      value={item.description}
                      onChange={e =>
                        updateItem(
                          index,
                          "description",
                          e.target.value
                        )
                      }
                      required
                    />
                  </div>

                  <div className="quotes-field">
                    <label>Quantité</label>

                    <input
                      type="number"
                      min="0.001"
                      step="0.001"
                      value={item.quantity}
                      onChange={e =>
                        updateItem(index, "quantity", e.target.value)
                      }
                      required
                    />
                  </div>

                  <div className="quotes-field">
                    <label>Prix unitaire</label>

                    <input
                      type="number"
                      min="0"
                      step="0.001"
                      value={item.unitPrice}
                      onChange={e =>
                        updateItem(index, "unitPrice", e.target.value)
                      }
                      required
                    />
                  </div>

                  <div className="quotes-field">
                    <label>TVA %</label>

                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={item.taxRate}
                      onChange={e =>
                        updateItem(index, "taxRate", e.target.value)
                      }
                    />
                  </div>

                  <button
                    type="button"
                    className="quotes-remove-item"
                    title="Supprimer cette ligne"
                    onClick={() => removeItem(index)}
                    disabled={form.items.length === 1}
                  >
                    <X size={18} />
                  </button>

                </div>

              ))}

              {/* TOTAUX */}
              <div className="quotes-totals">

                <div>
                  <span>Total HT</span>
                  <strong>
                    {formatMoney(subtotal, form.currency)}
                  </strong>
                </div>

                <div>
                  <span>Total TVA</span>
                  <strong>
                    {formatMoney(taxTotal, form.currency)}
                  </strong>
                </div>

                <div className="quotes-grand-total">
                  <span>Total TTC</span>
                  <strong>
                    {formatMoney(total, form.currency)}
                  </strong>
                </div>

              </div>

              <div className="quotes-field">
                <label>Notes et conditions</label>

                <textarea
                  rows="3"
                  placeholder="Conditions de paiement, informations complémentaires..."
                  value={form.notes}
                  onChange={e =>
                    updateField("notes", e.target.value)
                  }
                />
              </div>

              {/* BOUTONS FORMULAIRE */}
              <div className="quotes-modal-footer">

                <button
                  type="button"
                  className="quotes-cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  className="quotes-primary-btn"
                  disabled={saving}
                >
                  {saving ? "Enregistrement..." : "Créer le devis"}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* DÉTAILS DU DEVIS */}
      {selectedQuote && (

        <div className="quotes-modal-overlay">

          <div className="quotes-modal">

            <div className="quotes-modal-header">

              <div>
                <h2>{selectedQuote.number}</h2>
                <p>Détails du devis</p>
              </div>

              <button
                type="button"
                className="quotes-close"
                onClick={() => setSelectedQuote(null)}
              >
                <X size={20} />
              </button>

            </div>

            <div className="quotes-detail">

              <p>
                <strong>Client :</strong>{" "}
                {selectedQuote.client?.name || "Client"}
              </p>

              <p>
                <strong>Date :</strong>{" "}
                {formatDate(selectedQuote.issueDate)}
              </p>

              <p>
                <strong>Validité :</strong>{" "}
                {formatDate(selectedQuote.validUntil)}
              </p>

              <h3>Prestations</h3>

              {selectedQuote.items?.map((item, index) => (

                <div className="quotes-detail-item" key={index}>

                  <span>
                    {item.description} × {item.quantity}
                  </span>

                  <strong>
                    {formatMoney(
                      item.quantity * item.unitPrice,
                      selectedQuote.currency
                    )}
                  </strong>

                </div>

              ))}

              <div className="quotes-detail-total">

                <p>
                  Total HT :{" "}
                  {formatMoney(
                    selectedQuote.subtotal,
                    selectedQuote.currency
                  )}
                </p>

                <p>
                  TVA :{" "}
                  {formatMoney(
                    selectedQuote.taxTotal,
                    selectedQuote.currency
                  )}
                </p>

                <h3>
                  Total TTC :{" "}
                  {formatMoney(
                    selectedQuote.total,
                    selectedQuote.currency
                  )}
                </h3>

              </div>

              <div className="quotes-field">
                <label>Modifier le statut</label>

                <select
                  value={selectedQuote.status}
                  onChange={e =>
                    updateStatus(selectedQuote, e.target.value)
                  }
                >
                  <option value="draft">Brouillon</option>
                  <option value="sent">Envoyé</option>
                  <option value="accepted">Accepté</option>
                  <option value="rejected">Refusé</option>
                  <option value="expired">Expiré</option>
                </select>
              </div>

              {selectedQuote.notes && (
                <p className="quotes-notes">
                  <strong>Notes :</strong> {selectedQuote.notes}
                </p>
              )}

            </div>

            {/* BOUTONS DÉTAILS */}
            <div className="quotes-modal-footer">

              <button
                type="button"
                className="quotes-cancel-btn"
                onClick={() => setSelectedQuote(null)}
              >
                Fermer
              </button>

              <button
                type="button"
                className="quotes-primary-btn"
                onClick={() => downloadQuotePDF(selectedQuote)}
              >
                <Download size={17} />
                Télécharger PDF
              </button>

            </div>

          </div>

        </div>

      )}

    </section>
  );
}
