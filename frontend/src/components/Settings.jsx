
import { useEffect, useState } from "react";
import {
  Settings as SettingsIcon,
  Building2,
  FileText,
  Bell,
  Save,
  RefreshCw,
  CheckCircle
} from "lucide-react";
import { apiRequest } from "../services/api.js";

const defaultSettings = {
  companyName: "",
  logo: "",
  taxId: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  country: "",
  currency: "EUR",
  taxRate: 19,
  invoicePrefix: "FAC",
  quotePrefix: "DEV",
  paymentTerm: 30,
  termsAndConditions: "",
  legalNotice: "",
  footerText: "",
  signature: "",
  language: "fr",
  dateFormat: "DD/MM/YYYY",
  notifications: true,
  darkMode: false
};

export default function Settings() {
  const [settings, setSettings] = useState(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadSettings() {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/settings");
      setSettings({ ...defaultSettings, ...data });
    } catch (err) {
      setError(err.message || "Impossible de charger les paramètres.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    setSettings((previous) => ({
      ...previous,
      [name]: type === "checkbox"
        ? checked
        : type === "number"
          ? Number(value)
          : value
    }));

    setSuccess("");
  }

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const data = await apiRequest("/settings", {
        method: "PUT",
        body: JSON.stringify(settings)
      });

      setSettings({ ...defaultSettings, ...data.settings });
      setSuccess(data.message || "Paramètres enregistrés avec succès.");
    } catch (err) {
      setError(err.message || "Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="settings-loading">Chargement des paramètres...</div>;
  }

  return (
    <section className="settings-page">
      <div className="settings-header">
        <div>
          <h2>Paramètres</h2>
          <p>Gérez les informations et les préférences de votre entreprise.</p>
        </div>
        <SettingsIcon size={28} />
      </div>

      {error && <div className="settings-alert">{error}</div>}

      {success && (
        <div className="settings-success">
          <CheckCircle size={18} />
          {success}
        </div>
      )}

      <form onSubmit={handleSave}>
        <div className="settings-card">
          <div className="settings-card-heading">
            <Building2 size={20} />
            <div>
              <h3>Informations de l'entreprise</h3>
              <p>Identité et coordonnées de votre entreprise.</p>
            </div>
          </div>

          <div className="settings-grid">
            <div className="settings-field">
              <label>Nom de l'entreprise</label>
              <input name="companyName" value={settings.companyName} onChange={handleChange} placeholder="Nom de votre entreprise" />
            </div>

            <div className="settings-field">
              <label>Matricule fiscal</label>
              <input name="taxId" value={settings.taxId} onChange={handleChange} placeholder="Identifiant fiscal" />
            </div>

            <div className="settings-field">
              <label>E-mail professionnel</label>
              <input type="email" name="email" value={settings.email} onChange={handleChange} placeholder="contact@entreprise.com" />
            </div>

            <div className="settings-field">
              <label>Téléphone</label>
              <input name="phone" value={settings.phone} onChange={handleChange} placeholder="+216 XX XXX XXX" />
            </div>

            <div className="settings-field">
              <label>Adresse</label>
              <input name="address" value={settings.address} onChange={handleChange} placeholder="Adresse de l'entreprise" />
            </div>

            <div className="settings-field">
              <label>Ville</label>
              <input name="city" value={settings.city} onChange={handleChange} placeholder="Tunis" />
            </div>

            <div className="settings-field">
              <label>Pays</label>
              <input name="country" value={settings.country} onChange={handleChange} placeholder="Tunisie" />
            </div>

            <div className="settings-field">
              <label>Logo (URL)</label>
              <input name="logo" value={settings.logo} onChange={handleChange} placeholder="https://..." />
            </div>
          </div>
        </div>

        <div className="settings-card">
          <div className="settings-card-heading">
            <FileText size={20} />
            <div>
              <h3>Préférences de facturation</h3>
              <p>Personnalisez vos factures et vos devis.</p>
            </div>
          </div>

          <div className="settings-grid">
            <div className="settings-field">
              <label>Devise par défaut</label>
              <select name="currency" value={settings.currency} onChange={handleChange}>
                <option value="EUR">Euro (EUR)</option>
                <option value="TND">Dinar tunisien (TND)</option>
                <option value="GNF">Franc guinéen (GNF)</option>
                <option value="USD">Dollar américain (USD)</option>
                <option value="XOF">Franc CFA (XOF)</option>
              </select>
            </div>

            <div className="settings-field">
              <label>Taux de TVA (%)</label>
              <input type="number" min="0" max="100" step="0.01" name="taxRate" value={settings.taxRate} onChange={handleChange} />
            </div>

            <div className="settings-field">
              <label>Préfixe des factures</label>
              <input name="invoicePrefix" value={settings.invoicePrefix} onChange={handleChange} />
            </div>

            <div className="settings-field">
              <label>Préfixe des devis</label>
              <input name="quotePrefix" value={settings.quotePrefix} onChange={handleChange} />
            </div>

            <div className="settings-field">
              <label>Délai de paiement (jours)</label>
              <input type="number" min="0" max="365" name="paymentTerm" value={settings.paymentTerm} onChange={handleChange} />
            </div>
          </div>
        </div>

        <div className="settings-card">
          <div className="settings-card-heading">
            <FileText size={20} />
            <div>
              <h3>Documents et mentions légales</h3>
              <p>Textes à utiliser sur vos documents commerciaux.</p>
            </div>
          </div>

          <div className="settings-grid settings-grid-single">
            <div className="settings-field">
              <label>Conditions générales de vente</label>
              <textarea name="termsAndConditions" rows="4" value={settings.termsAndConditions} onChange={handleChange} placeholder="Saisissez vos conditions générales..." />
            </div>

            <div className="settings-field">
              <label>Mentions légales</label>
              <textarea name="legalNotice" rows="3" value={settings.legalNotice} onChange={handleChange} placeholder="Vos mentions légales..." />
            </div>

            <div className="settings-field">
              <label>Texte de pied de page</label>
              <textarea name="footerText" rows="2" value={settings.footerText} onChange={handleChange} placeholder="Merci pour votre confiance." />
            </div>

            <div className="settings-field">
              <label>Signature de l'entreprise</label>
              <input name="signature" value={settings.signature} onChange={handleChange} placeholder="Nom du responsable" />
            </div>
          </div>
        </div>

        <div className="settings-card">
          <div className="settings-card-heading">
            <Bell size={20} />
            <div>
              <h3>Préférences de l'application</h3>
              <p>Choisissez votre langue et vos préférences.</p>
            </div>
          </div>

          <div className="settings-grid">
            <div className="settings-field">
              <label>Langue</label>
              <select name="language" value={settings.language} onChange={handleChange}>
                <option value="fr">Français</option>
                <option value="en">English</option>
              </select>
            </div>

            <div className="settings-field">
              <label>Format de date</label>
              <select name="dateFormat" value={settings.dateFormat} onChange={handleChange}>
                <option value="DD/MM/YYYY">JJ/MM/AAAA</option>
                <option value="MM/DD/YYYY">MM/JJ/AAAA</option>
                <option value="YYYY-MM-DD">AAAA-MM-JJ</option>
              </select>
            </div>

            <label className="settings-toggle">
              <input type="checkbox" name="notifications" checked={settings.notifications} onChange={handleChange} />
              <span>Activer les notifications</span>
            </label>

            <label className="settings-toggle">
              <input type="checkbox" name="darkMode" checked={settings.darkMode} onChange={handleChange} />
              <span>Mode sombre (préférence enregistrée)</span>
            </label>
          </div>
        </div>

        <div className="settings-actions">
          <button type="button" className="settings-reset" onClick={loadSettings} disabled={saving}>
            <RefreshCw size={17} />
            Recharger
          </button>

          <button type="submit" className="settings-save" disabled={saving}>
            <Save size={17} />
            {saving ? "Enregistrement..." : "Enregistrer les paramètres"}
          </button>
        </div>
      </form>
    </section>
  );
}
