
import { useEffect, useMemo, useState } from "react";
import {
  Package, Plus, Search, RefreshCw, X, Pencil,
  Trash2, Boxes, TrendingUp
} from "lucide-react";
import { apiRequest } from "../services/api.js";

const emptyForm = {
  name: "",
  description: "",
  sku: "",
  unitPrice: "",
  currency: "EUR",
  taxRate: "0"
};

const money = (value, currency = "EUR") =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency
  }).format(Number(value || 0));

export default function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  async function loadProducts() {
    try {
      setLoading(true);
      setError("");
      const data = await apiRequest("/products");
      setProducts(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    const term = search.toLowerCase().trim();

    return products.filter(product =>
      product.name.toLowerCase().includes(term) ||
      (product.sku || "").toLowerCase().includes(term) ||
      (product.description || "").toLowerCase().includes(term)
    );
  }, [products, search]);

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  }

  function openEdit(product) {
    setEditingId(product._id);
    setForm({
      name: product.name || "",
      description: product.description || "",
      sku: product.sku || "",
      unitPrice: String(product.unitPrice ?? ""),
      currency: product.currency || "EUR",
      taxRate: String(product.taxRate ?? 0)
    });
    setError("");
    setModalOpen(true);
  }

  function updateField(field, value) {
    setForm(previous => ({
      ...previous,
      [field]: value
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.name.trim()) {
      setError("Le nom du produit est obligatoire.");
      return;
    }

    if (
      form.unitPrice === "" ||
      !Number.isFinite(Number(form.unitPrice)) ||
      Number(form.unitPrice) < 0
    ) {
      setError("Le prix unitaire est invalide.");
      return;
    }

    if (
      !Number.isFinite(Number(form.taxRate)) ||
      Number(form.taxRate) < 0 ||
      Number(form.taxRate) > 100
    ) {
      setError("Le taux de TVA doit être compris entre 0 et 100.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        ...form,
        unitPrice: Number(form.unitPrice),
        taxRate: Number(form.taxRate)
      };

      if (editingId) {
        await apiRequest(`/products/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
        setSuccess("Produit modifié avec succès.");
      } else {
        await apiRequest("/products", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        setSuccess("Produit ajouté avec succès.");
      }

      setModalOpen(false);
      await loadProducts();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product) {
    const confirmed = window.confirm(
      `Supprimer le produit « ${product.name} » ?`
    );

    if (!confirmed) return;

    try {
      setError("");
      await apiRequest(`/products/${product._id}`, {
        method: "DELETE"
      });
      setSuccess("Produit supprimé avec succès.");
      await loadProducts();
    } catch (err) {
      setError(err.message);
    }
  }

  const totalValue = products.reduce(
    (sum, product) => sum + Number(product.unitPrice || 0),
    0
  );

  return (
    <div className="products-page">
      <div className="products-header">
        <div>
          <span className="section-eyebrow">CATALOGUE</span>
          <h1>Produits et services</h1>
          <p>Gérez les articles et services utilisés dans vos factures.</p>
        </div>

        <button className="primary-btn" onClick={openCreate}>
          <Plus size={18} />
          Nouveau produit
        </button>
      </div>

      {success && (
        <div className="products-success">
          {success}
          <button onClick={() => setSuccess("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {error && !modalOpen && (
        <div className="products-error">{error}</div>
      )}

      <div className="products-stats">
        <div className="product-stat-card">
          <div className="product-stat-icon"><Package /></div>
          <div>
            <span>Total des produits</span>
            <strong>{products.length}</strong>
          </div>
        </div>

        <div className="product-stat-card">
          <div className="product-stat-icon"><Boxes /></div>
          <div>
            <span>Produits affichés</span>
            <strong>{filteredProducts.length}</strong>
          </div>
        </div>

        <div className="product-stat-card">
          <div className="product-stat-icon"><TrendingUp /></div>
          <div>
            <span>Somme des prix unitaires</span>
            <strong>{money(totalValue, "EUR")}</strong>
          </div>
        </div>
      </div>

      <div className="products-toolbar">
        <div className="products-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Rechercher un produit..."
            value={search}
            onChange={event => setSearch(event.target.value)}
          />
        </div>

        <button
          className="secondary-btn"
          onClick={loadProducts}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Actualiser
        </button>
      </div>

      <div className="products-table-card">
        {loading ? (
          <div className="products-empty">Chargement des produits...</div>
        ) : filteredProducts.length === 0 ? (
          <div className="products-empty">
            <Package size={40} />
            <h3>Aucun produit trouvé</h3>
            <p>Ajoutez votre premier produit ou service.</p>
            <button className="primary-btn" onClick={openCreate}>
              <Plus size={17} />
              Ajouter un produit
            </button>
          </div>
        ) : (
          <div className="products-table-scroll">
            <table className="products-table">
              <thead>
                <tr>
                  <th>Produit</th>
                  <th>Référence</th>
                  <th>Prix unitaire</th>
                  <th>TVA</th>
                  <th>Devise</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map(product => (
                  <tr key={product._id}>
                    <td>
                      <div className="product-name-cell">
                        <div className="product-avatar">
                          <Package size={18} />
                        </div>
                        <div>
                          <strong>{product.name}</strong>
                          <small>{product.description || "Aucune description"}</small>
                        </div>
                      </div>
                    </td>
                    <td>{product.sku || "—"}</td>
                    <td className="product-price">
                      {money(product.unitPrice, product.currency)}
                    </td>
                    <td>{product.taxRate || 0}%</td>
                    <td>{product.currency}</td>
                    <td>
                      <div className="product-actions">
                        <button
                          className="product-edit-btn"
                          title="Modifier"
                          onClick={() => openEdit(product)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          className="product-delete-btn"
                          title="Supprimer"
                          onClick={() => deleteProduct(product)}
                        >
                          <Trash2 size={16} />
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

      {modalOpen && (
        <div
          className="product-modal-overlay"
          onMouseDown={event => {
            if (event.target === event.currentTarget) {
              setModalOpen(false);
            }
          }}
        >
          <div className="product-modal">
            <div className="product-modal-header">
              <div>
                <h2>{editingId ? "Modifier le produit" : "Nouveau produit"}</h2>
                <p>Renseignez les informations de votre article.</p>
              </div>
              <button
                className="product-close-btn"
                onClick={() => setModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {error && <div className="products-error">{error}</div>}

              <div className="product-form-grid">
                <label className="product-form-full">
                  Nom du produit *
                  <input
                    value={form.name}
                    onChange={event => updateField("name", event.target.value)}
                    placeholder="Ex. Développement web"
                    required
                  />
                </label>

                <label className="product-form-full">
                  Description
                  <textarea
                    value={form.description}
                    onChange={event => updateField("description", event.target.value)}
                    placeholder="Description du produit ou service"
                    rows="3"
                  />
                </label>

                <label>
                  Référence (SKU)
                  <input
                    value={form.sku}
                    onChange={event => updateField("sku", event.target.value)}
                    placeholder="Ex. PROD-001"
                  />
                </label>

                <label>
                  Prix unitaire *
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.unitPrice}
                    onChange={event => updateField("unitPrice", event.target.value)}
                    placeholder="0.00"
                    required
                  />
                </label>

                <label>
                  Devise
                  <select
                    value={form.currency}
                    onChange={event => updateField("currency", event.target.value)}
                  >
                    <option value="EUR">EUR - Euro</option>
                    <option value="TND">TND - Dinar tunisien</option>
                    <option value="USD">USD - Dollar</option>
                    <option value="GNF">GNF - Franc guinéen</option>
                  </select>
                </label>

                <label>
                  TVA (%)
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={form.taxRate}
                    onChange={event => updateField("taxRate", event.target.value)}
                  />
                </label>
              </div>

              <div className="product-modal-footer">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setModalOpen(false)}
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Enregistrement..."
                    : editingId
                      ? "Enregistrer les modifications"
                      : "Ajouter le produit"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
