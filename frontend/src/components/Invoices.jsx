
import { useEffect, useMemo, useState } from "react";
import {
  Plus, Search, RefreshCw, X, FileText, Trash2,
  Eye, Send, CheckCircle, Clock, AlertCircle
} from "lucide-react";
import { apiRequest, getClients } from "../services/api.js";

const emptyItem = {
  description: "",
  quantity: 1,
  unitPrice: 0,
  taxRate: 19
};

const formatMoney = (value, currency = "EUR") =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency
  }).format(Number(value || 0));

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    client: "",
    issueDate: new Date().toISOString().slice(0, 10),
    dueDate: "",
    currency: "EUR",
    items: [{ ...emptyItem }],
    notes: ""
  });

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [invoiceData, clientData] = await Promise.all([
        apiRequest("/invoices"),
        getClients()
      ]);

      setInvoices(invoiceData);
      setClients(clientData);
    } catch (err) {
      setError(err.message || "Impossible de charger les factures.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const totals = useMemo(() => {
    const subtotal = form.items.reduce(
      (sum, item) =>
        sum + Number(item.quantity || 0) * Number(item.unitPrice || 0),
      0
    );

    const taxTotal = form.items.reduce(
      (sum, item) =>
        sum +
        Number(item.quantity || 0) *
        Number(item.unitPrice || 0) *
        Number(item.taxRate || 0) / 100,
      0
    );

    return {
      subtotal: Number(subtotal.toFixed(2)),
      taxTotal: Number(taxTotal.toFixed(2)),
      total: Number((subtotal + taxTotal).toFixed(2))
    };
  }, [form.items]);

  const filteredInvoices = invoices.filter(invoice => {
    const clientName = invoice.client?.name || "";
    const number = invoice.number || "";

    return `${clientName} ${number}`
      .toLowerCase()
      .includes(search.toLowerCase());
  });

  function updateForm(field, value) {
    setForm(previous => ({ ...previous, [field]: value }));
  }

  function updateItem(index, field, value) {
    setForm(previous => ({
      ...previous,
      items: previous.items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    }));
  }

  function addItem() {
    setForm(previous => ({
      ...previous,
      items: [...previous.items, { ...emptyItem }]
    }));
  }

  function removeItem(index) {
    setForm(previous => ({
      ...previous,
      items: previous.items.filter((_, i) => i !== index)
    }));
  }

  function resetForm() {
    setForm({
      client: "",
      issueDate: new Date().toISOString().slice(0, 10),
      dueDate: "",
      currency: "EUR",
      items: [{ ...emptyItem }],
      notes: ""
    });
  }

  async function handleSubmit(event) {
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

    const invalidItem = form.items.some(item =>
      !item.description.trim() ||
      Number(item.quantity) <= 0 ||
      Number(item.unitPrice) < 0 ||
      Number(item.taxRate) < 0 ||
      Number(item.taxRate) > 100
    );

    if (invalidItem) {
      setError("Vérifie les informations de chaque prestation.");
      return;
    }

    setSaving(true);

    try {
      await apiRequest("/invoices", {
        method: "POST",
        body: JSON.stringify(form)
      });

      setSuccess("Facture créée avec succès.");
      setShowForm(false);
      resetForm();
      await loadData();
    } catch (err) {
      setError(err.message || "Erreur lors de la création.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteInvoice(id) {
    if (!window.confirm("Supprimer définitivement cette facture ?")) return;

    try {
      await apiRequest(`/invoices/${id}`, { method: "DELETE" });
      setSuccess("Facture supprimée.");
      await loadData();
    } catch (err) {
      setError(err.message || "Impossible de supprimer la facture.");
    }
  }

  async function changeStatus(id, status) {
    try {
      await apiRequest(`/invoices/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status })
      });
      await loadData();
      setSuccess("Statut de la facture mis à jour.");
    } catch (err) {
      setError(err.message || "Impossible de modifier le statut.");
    }
  }

  const statusLabels = {
    draft: "Brouillon",
    sent: "Envoyée",
    paid: "Payée",
    overdue: "En retard",
    cancelled: "Annulée"
  };

  const statusClasses = {
    draft: "draft",
    sent: "sent",
    paid: "paid",
    overdue: "overdue",
    cancelled: "cancelled"
  };

  return (
    <div className="invoices-page">
      <div className="invoices-heading">
        <div>
          <span className="section-eyebrow">GESTION COMMERCIALE</span>
          <h1>Factures</h1>
          <p>Crée et suis tes factures clients.</p>
        </div>

        <button
          className="primary-btn"
          onClick={() => {
            setError("");
            setShowForm(true);
          }}
        >
          <Plus size={18} /> Nouvelle facture
        </button>
      </div>

      {error && <div className="invoice-alert error">{error}</div>}
      {success && <div className="invoice-alert success">{success}</div>}

      <div className="invoice-stats">
        <div className="invoice-stat">
          <span>Total des factures</span>
          <strong>{invoices.length}</strong>
        </div>
        <div className="invoice-stat">
          <span>Payées</span>
          <strong>{invoices.filter(i => i.status === "paid").length}</strong>
        </div>
        <div className="invoice-stat">
          <span>En attente</span>
          <strong>{invoices.filter(i => i.status === "sent").length}</strong>
        </div>
        <div className="invoice-stat">
          <span>En retard</span>
          <strong>{invoices.filter(i => i.status === "overdue").length}</strong>
        </div>
      </div>

      {showForm && (
        <div className="invoice-modal-overlay">
          <div className="invoice-modal">
            <div className="invoice-modal-header">
              <div>
                <h2>Nouvelle facture</h2>
                <p>Renseigne les informations de facturation.</p>
              </div>
              <button
                className="icon-btn"
                type="button"
                onClick={() => setShowForm(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="invoice-form-grid">
                <label className="invoice-field">
                  Client *
                  <select
                    value={form.client}
                    onChange={e => updateForm("client", e.target.value)}
                    required
                  >
                    <option value="">Sélectionner un client</option>
                    {clients.map(client => (
                      <option key={client._id} value={client._id}>
                        {client.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="invoice-field">
                  Devise
                  <select
                    value={form.currency}
                    onChange={e => updateForm("currency", e.target.value)}
                  >
                    <option value="EUR">EUR (€)</option>
                    <option value="TND">TND</option>
                    <option value="USD">USD ($)</option>
                    <option value="GNF">GNF</option>
                  </select>
                </label>

                <label className="invoice-field">
                  Date d'émission
                  <input
                    type="date"
                    value={form.issueDate}
                    onChange={e => updateForm("issueDate", e.target.value)}
                    required
                  />
                </label>

                <label className="invoice-field">
                  Date d'échéance
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={e => updateForm("dueDate", e.target.value)}
                  />
                </label>
              </div>

              <div className="invoice-items-heading">
                <h3>Articles et prestations</h3>
                <button type="button" className="secondary-btn" onClick={addItem}>
                  <Plus size={16} /> Ajouter
                </button>
              </div>

              {form.items.map((item, index) => (
                <div className="invoice-item-row" key={index}>
                  <label className="invoice-field item-description">
                    Description
                    <input
                      value={item.description}
                      onChange={e => updateItem(index, "description", e.target.value)}
                      placeholder="Ex. Développement web"
                      required
                    />
                  </label>

                  <label className="invoice-field">
                    Quantité
                    <input
                      type="number"
                      min="0.001"
                      step="0.001"
                      value={item.quantity}
                      onChange={e => updateItem(index, "quantity", e.target.value)}
                      required
                    />
                  </label>

                  <label className="invoice-field">
                    Prix unitaire
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unitPrice}
                      onChange={e => updateItem(index, "unitPrice", e.target.value)}
                      required
                    />
                  </label>

                  <label className="invoice-field">
                    TVA %
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={item.taxRate}
                      onChange={e => updateItem(index, "taxRate", e.target.value)}
                    />
                  </label>

                  <button
                    type="button"
                    className="remove-item-btn"
                    onClick={() => removeItem(index)}
                    disabled={form.items.length === 1}
                    title="Supprimer cette ligne"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}

              <label className="invoice-field">
                Notes
                <textarea
                  rows="3"
                  value={form.notes}
                  onChange={e => updateForm("notes", e.target.value)}
                  placeholder="Informations complémentaires..."
                />
              </label>

              <div className="invoice-total-box">
                <div>
                  <span>Sous-total HT</span>
                  <strong>{formatMoney(totals.subtotal, form.currency)}</strong>
                </div>
                <div>
                  <span>Total TVA</span>
                  <strong>{formatMoney(totals.taxTotal, form.currency)}</strong>
                </div>
                <div className="invoice-grand-total">
                  <span>Total TTC</span>
                  <strong>{formatMoney(totals.total, form.currency)}</strong>
                </div>
              </div>

              <div className="invoice-form-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setShowForm(false)}
                >
                  Annuler
                </button>
                <button type="submit" className="primary-btn" disabled={saving}>
                  {saving ? "Enregistrement..." : "Créer la facture"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="invoices-list-panel">
        <div className="invoices-toolbar">
          <div>
            <h2>Liste des factures</h2>
            <p>{filteredInvoices.length} facture(s)</p>
          </div>

          <div className="invoices-toolbar-actions">
            <div className="invoice-search">
              <Search size={17} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Rechercher..."
              />
            </div>
            <button className="icon-btn" onClick={loadData} title="Actualiser">
              <RefreshCw size={17} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="invoice-empty">Chargement des factures...</div>
        ) : filteredInvoices.length === 0 ? (
          <div className="invoice-empty">
            <FileText size={38} />
            <h3>Aucune facture</h3>
            <p>Crée ta première facture pour commencer.</p>
          </div>
        ) : (
          <div className="invoice-table-wrap">
            <table className="invoice-table">
              <thead>
                <tr>
                  <th>Numéro</th>
                  <th>Client</th>
                  <th>Date</th>
                  <th>Montant</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvoices.map(invoice => (
                  <tr key={invoice._id}>
                    <td><strong>{invoice.number}</strong></td>
                    <td>{invoice.client?.name || "Client inconnu"}</td>
                    <td>
                      {new Date(invoice.issueDate).toLocaleDateString("fr-FR")}
                    </td>
                    <td>
                      <strong>{formatMoney(invoice.total, invoice.currency)}</strong>
                    </td>
                    <td>
                      <span className={`invoice-status ${statusClasses[invoice.status]}`}>
                        {statusLabels[invoice.status] || invoice.status}
                      </span>
                    </td>
                    <td>
                      <div className="invoice-actions">
                        {invoice.status !== "paid" && invoice.status !== "cancelled" && (
                          <button
                            title="Marquer comme payée"
                            onClick={() => changeStatus(invoice._id, "paid")}
                          >
                            <CheckCircle size={17} />
                          </button>
                        )}
                        {invoice.status === "draft" && (
                          <button
                            title="Marquer comme envoyée"
                            onClick={() => changeStatus(invoice._id, "sent")}
                          >
                            <Send size={17} />
                          </button>
                        )}
                        <button
                          title="Supprimer"
                          className="danger-action"
                          onClick={() => deleteInvoice(invoice._id)}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
