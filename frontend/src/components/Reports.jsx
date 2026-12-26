
import { useEffect, useMemo, useState } from "react";
import {
  RefreshCw,
  FileText,
  CreditCard,
  TrendingUp,
  ClipboardList
} from "lucide-react";
import { apiRequest, getPayments } from "../services/api.js";

const money = (amount, currency = "EUR") =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency
  }).format(amount || 0);

export default function Reports() {
  const [invoices, setInvoices] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadReports() {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.allSettled([
        apiRequest("/invoices"),
        apiRequest("/quotes"),
        getPayments()
      ]);

      if (results[0].status === "fulfilled") {
        setInvoices(results[0].value);
      } else {
        throw new Error("Impossible de charger les factures.");
      }

      if (results[1].status === "fulfilled") {
        setQuotes(results[1].value);
      } else {
        throw new Error("Impossible de charger les devis.");
      }

      if (results[2].status === "fulfilled") {
        setPayments(results[2].value);
      } else {
        setPayments([]);
        setError("Historique des paiements indisponible. Vérifiez le module Paiements.");
      }
    } catch (err) {
      setError(err.message || "Erreur lors du chargement des rapports.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  const currencies = useMemo(() => {
    const values = new Set([
      ...invoices.map((invoice) => invoice.currency || "EUR"),
      ...payments.map((payment) => payment.invoice?.currency || "EUR")
    ]);

    return [...values];
  }, [invoices, payments]);

  const stats = useMemo(() => {
    return currencies.map((currency) => {
      const currencyInvoices = invoices.filter(
        (invoice) => (invoice.currency || "EUR") === currency
      );

      const currencyPayments = payments.filter(
        (payment) => (payment.invoice?.currency || "EUR") === currency
      );

      const totalInvoiced = currencyInvoices
        .filter((invoice) => invoice.status !== "cancelled")
        .reduce((sum, invoice) => sum + invoice.total, 0);

      const totalPaid = currencyPayments.reduce(
        (sum, payment) => sum + payment.amount,
        0
      );

      const remaining = currencyInvoices
        .filter((invoice) => invoice.status !== "cancelled")
        .reduce(
          (sum, invoice) =>
            sum + Math.max(0, invoice.total - (invoice.amountPaid || 0)),
          0
        );

      return {
        currency,
        totalInvoiced,
        totalPaid,
        remaining,
        invoiceCount: currencyInvoices.length
      };
    });
  }, [currencies, invoices, payments]);

  const paidInvoices = invoices.filter(
    (invoice) => invoice.status === "paid"
  ).length;

  const acceptedQuotes = quotes.filter(
    (quote) => quote.status === "accepted"
  ).length;

  const monthlyData = useMemo(() => {
    const now = new Date();

    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(
        now.getFullYear(),
        now.getMonth() - (5 - index),
        1
      );

      const monthPayments = payments.filter((payment) => {
        const paymentDate = new Date(payment.paymentDate);

        return (
          paymentDate.getMonth() === date.getMonth() &&
          paymentDate.getFullYear() === date.getFullYear()
        );
      });

      const totals = {};

      monthPayments.forEach((payment) => {
        const currency = payment.invoice?.currency || "EUR";
        totals[currency] = (totals[currency] || 0) + payment.amount;
      });

      return {
        label: date.toLocaleDateString("fr-FR", { month: "short" }),
        totals
      };
    });
  }, [payments]);

  const maxMonthlyValue = Math.max(
    1,
    ...monthlyData.flatMap((month) => Object.values(month.totals))
  );

  return (
    <section className="reports-page">
      <div className="reports-header">
        <div>
          <h2>Rapports & statistiques</h2>
          <p>Analysez les performances de votre activité.</p>
        </div>

        <button
          className="reports-refresh"
          onClick={loadReports}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Actualiser
        </button>
      </div>

      {error && <div className="reports-alert">{error}</div>}

      {loading ? (
        <div className="reports-empty">Chargement des rapports...</div>
      ) : (
        <>
          <div className="reports-summary">
            <div className="reports-summary-card">
              <span><FileText size={18} /> Factures émises</span>
              <strong>{invoices.length}</strong>
              <small>Nombre total de factures</small>
            </div>

            <div className="reports-summary-card">
              <span><CreditCard size={18} /> Factures payées</span>
              <strong>{paidInvoices}</strong>
              <small>Factures entièrement réglées</small>
            </div>

            <div className="reports-summary-card">
              <span><ClipboardList size={18} /> Devis acceptés</span>
              <strong>{acceptedQuotes}</strong>
              <small>Devis confirmés par les clients</small>
            </div>

            <div className="reports-summary-card">
              <span><TrendingUp size={18} /> Paiements reçus</span>
              <strong>{payments.length}</strong>
              <small>Règlements enregistrés</small>
            </div>
          </div>

          <div className="reports-panel">
            <div className="reports-panel-heading">
              <div>
                <h3>Synthèse financière</h3>
                <p>Les montants sont séparés par devise.</p>
              </div>
            </div>

            {stats.length === 0 ? (
              <div className="reports-empty">
                Aucune donnée financière disponible.
              </div>
            ) : (
              <div className="reports-financial-grid">
                {stats.map((item) => (
                  <div className="reports-financial-card" key={item.currency}>
                    <h4>Devise : {item.currency}</h4>

                    <div>
                      <span>Total facturé</span>
                      <strong>{money(item.totalInvoiced, item.currency)}</strong>
                    </div>

                    <div>
                      <span>Total encaissé</span>
                      <strong className="reports-green">
                        {money(item.totalPaid, item.currency)}
                      </strong>
                    </div>

                    <div>
                      <span>Reste à encaisser</span>
                      <strong className="reports-orange">
                        {money(item.remaining, item.currency)}
                      </strong>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="reports-panel">
            <div className="reports-panel-heading">
              <div>
                <h3>Évolution des encaissements</h3>
                <p>Activité des six derniers mois.</p>
              </div>
            </div>

            <div className="reports-chart">
              {monthlyData.map((month, index) => (
                <div className="reports-chart-column" key={index}>
                  <div className="reports-chart-bars">
                    {currencies.map((currency) => {
                      const value = month.totals[currency] || 0;
                      const height = value
                        ? Math.max(5, (value / maxMonthlyValue) * 150)
                        : 0;

                      return (
                        <div
                          key={currency}
                          className="reports-chart-bar"
                          style={{ height: `${height}px` }}
                          title={`${money(value, currency)} - ${currency}`}
                        />
                      );
                    })}
                  </div>

                  <span>{month.label}</span>
                </div>
              ))}
            </div>

            <div className="reports-legend">
              {currencies.map((currency) => (
                <span key={currency}>{currency}</span>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
