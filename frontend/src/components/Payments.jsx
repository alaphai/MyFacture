
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  RefreshCw,
  Search,
  X,
  CreditCard,
  CheckCircle,
  Clock
} from "lucide-react";
import { apiRequest, getPayments, createPayment } from "../services/api.js";

const emptyForm = {
  invoiceId: "",
  amount: "",
  paymentDate: new Date().toISOString().slice(0, 10),
  method: "cash",
  reference: "",
  notes: ""
};

const methods = {
  cash: "Espèces",
  bank_transfer: "Virement bancaire",
  card: "Carte bancaire",
  check: "Chèque",
  mobile_money: "Mobile Money",
  other: "Autre"
};

const formatMoney = (amount, currency = "EUR") =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency
  }).format(amount || 0);

const formatDate = (date) =>
  date ? new Date(date).toLocaleDateString("fr-FR") : "—";

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [paymentData, invoiceData] = await Promise.all([
        getPayments(),
        apiRequest("/invoices")
      ]);

      setPayments(paymentData);
      setInvoices(invoiceData);
    } catch (err) {
      setError(err.message || "Impossible de charger les paiements.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const availableInvoices = useMemo(() => {
    return invoices.filter((invoice) => {
      const remaining = invoice.total - (invoice.amountPaid || 0);
      return !["draft", "cancelled", "paid"].includes(invoice.status)
        && remaining > 0.001;
    });
  }, [invoices]);

  const selectedInvoice = invoices.find(
    (invoice) => invoice._id === form.invoiceId
  );

  const remainingAmount = selectedInvoice
    ? Math.max(0, selectedInvoice.total - (selectedInvoice.amountPaid || 0))
    : 0;

  const filteredPayments = payments.filter((payment) => {
    const invoiceNumber = payment.invoice?.number || "";
    const clientName = payment.invoice?.client?.name || "";
    const term = search.toLowerCase();

    return (
      invoiceNumber.toLowerCase().includes(term) ||
      clientName.toLowerCase().includes(term) ||
      (methods[payment.method] || "").toLowerCase().includes(term)
    );
  });

  const totalReceived = payments.reduce(
    (sum, payment) => sum + payment.amount,
    0
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.invoiceId) {
      setError("Veuillez sélectionner une facture.");
      return;
    }

    const amount = Number(form.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Veuillez saisir un montant valide.");
      return;
    }

    if (amount > remainingAmount + 0.001) {
      setError("Le montant dépasse le solde restant.");
      return;
    }

    setSaving(true);

    try {
      await createPayment({
        ...form,
        amount
      });

      setSuccess("Paiement enregistré avec succès.");
      setForm(emptyForm);
      setShowForm(false);
      await loadData();
    } catch (err) {
      setError(err.message || "Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="payments-page">
      <div className="payments-header">
        <div>
          <h2>Paiements</h2>
          <p>Suivez les règlements et les encaissements de vos clients.</p>
        </div>

        <div className="payments-header-actions">
          <button
            className="payments-refresh"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Actualiser
          </button>

          <button
            className="payments-primary"
            onClick={() => {
              setError("");
              setSuccess("");
              setShowForm(true);
            }}
          >
            <Plus size={18} />
            Nouveau paiement
          </button>
        </div>
      </div>

      {error && <div className="payments-alert error">{error}</div>}
      {success && <div className="payments-alert success">{success}</div>}

      <div className="payments-stats">
        <div className="payments-stat-card">
          <span>Total encaissé</span>
          <strong>{formatMoney(totalReceived)}</strong>
          <small>Tous les paiements enregistrés</small>
        </div>

        <div className="payments-stat-card">
          <span>Nombre de paiements</span>
          <strong>{payments.length}</strong>
          <small>Règlements enregistrés</small>
        </div>

        <div className="payments-stat-card">
          <span>Factures à régler</span>
          <strong>{availableInvoices.length}</strong>
          <small>Factures avec un solde restant</small>
        </div>
      </div>

      <div className="payments-panel">
        <div className="payments-panel-header">
          <div>
            <h3>Historique des paiements</h3>
            <p>Consultez les règlements reçus.</p>
          </div>

          <div className="payments-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Rechercher une facture ou un client..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="payments-empty">Chargement des paiements...</div>
        ) : filteredPayments.length === 0 ? (
          <div className="payments-empty">
            <CreditCard size={35} />
            <h3>Aucun paiement trouvé</h3>
            <p>Enregistrez votre premier règlement pour commencer.</p>
          </div>
        ) : (
          <div className="payments-table-wrap">
            <table className="payments-table">
              <thead>
                <tr>
                  <th>Facture</th>
                  <th>Client</th>
                  <th>Date</th>
                  <th>Moyen</th>
                  <th>Référence</th>
                  <th>Montant</th>
                </tr>
              </thead>

              <tbody>
                {filteredPayments.map((payment) => (
                  <tr key={payment._id}>
                    <td>
                      <strong>{payment.invoice?.number || "—"}</strong>
                    </td>
                    <td>{payment.invoice?.client?.name || "—"}</td>
                    <td>{formatDate(payment.paymentDate)}</td>
                    <td>{methods[payment.method] || payment.method}</td>
                    <td>{payment.reference || "—"}</td>
                    <td className="payments-amount">
                      {formatMoney(
                        payment.amount,
                        payment.invoice?.currency || "EUR"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div className="payments-modal-backdrop">
          <div className="payments-modal">
            <div className="payments-modal-header">
              <div>
                <h3>Enregistrer un paiement</h3>
                <p>Saisissez les informations du règlement.</p>
              </div>

              <button
                className="payments-close"
                onClick={() => setShowForm(false)}
                type="button"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="payments-form-group">
                <label>Facture *</label>
                <select
                  value={form.invoiceId}
                  onChange={(e) =>
                    setForm({ ...form, invoiceId: e.target.value, amount: "" })
                  }
                  required
                >
                  <option value="">Sélectionner une facture</option>
                  {availableInvoices.map((invoice) => (
                    <option key={invoice._id} value={invoice._id}>
                      {invoice.number} — {invoice.client?.name || "Client"}
                    </option>
                  ))}
                </select>
              </div>

              {selectedInvoice && (
                <div className="payments-balance">
                  <span>Solde restant</span>
                  <strong>
                    {formatMoney(remainingAmount, selectedInvoice.currency)}
                  </strong>
                </div>
              )}

              <div className="payments-form-grid">
                <div className="payments-form-group">
                  <label>Montant payé *</label>
                  <input
                    type="number"
                    min="0.001"
                    step="0.001"
                    max={remainingAmount || undefined}
                    placeholder="Ex : 250"
                    value={form.amount}
                    onChange={(e) =>
                      setForm({ ...form, amount: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="payments-form-group">
                  <label>Date du paiement *</label>
                  <input
                    type="date"
                    value={form.paymentDate}
                    onChange={(e) =>
                      setForm({ ...form, paymentDate: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div className="payments-form-group">
                <label>Moyen de paiement *</label>
                <select
                  value={form.method}
                  onChange={(e) =>
                    setForm({ ...form, method: e.target.value })
                  }
                >
                  {Object.entries(methods).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="payments-form-group">
                <label>Référence de transaction</label>
                <input
                  type="text"
                  placeholder="Ex : TRX-2026-001"
                  value={form.reference}
                  onChange={(e) =>
                    setForm({ ...form, reference: e.target.value })
                  }
                />
              </div>

              <div className="payments-form-group">
                <label>Notes</label>
                <textarea
                  rows="3"
                  placeholder="Informations complémentaires..."
                  value={form.notes}
                  onChange={(e) =>
                    setForm({ ...form, notes: e.target.value })
                  }
                />
              </div>

              <div className="payments-form-actions">
                <button
                  type="button"
                  className="payments-cancel"
                  onClick={() => setShowForm(false)}
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  className="payments-primary"
                  disabled={saving || !availableInvoices.length}
                >
                  <CheckCircle size={17} />
                  {saving ? "Enregistrement..." : "Enregistrer le paiement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
