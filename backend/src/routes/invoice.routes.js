
import { Router } from "express";
import mongoose from "mongoose";
import Invoice from "../models/Invoice.js";
import Client from "../models/Client.js";
import { requireAuth } from "../middleware/auth.js";
import { generateInvoicePDF } from "../utils/generateInvoicePDF.js";

const router = Router();

router.use(requireAuth);

// Générer un numéro de facture
async function generateInvoiceNumber(userId) {
  const count = await Invoice.countDocuments({ owner: userId });
  return `FAC-${String(count + 1).padStart(5, "0")}`;
}

// Calculer les montants
function calculateTotals(items) {
  const subtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0
  );

  const taxTotal = items.reduce(
    (sum, item) =>
      sum + item.quantity * item.unitPrice * (item.taxRate || 0) / 100,
    0
  );

  return {
    subtotal: Number(subtotal.toFixed(2)),
    taxTotal: Number(taxTotal.toFixed(2)),
    total: Number((subtotal + taxTotal).toFixed(2))
  };
}

// GET : récupérer toutes les factures
router.get("/", async (req, res, next) => {
  try {
    const invoices = await Invoice.find({ owner: req.userId })
      .populate("client", "name email")
      .sort({ createdAt: -1 });

    res.json(invoices);
  } catch (error) {
    next(error);
  }
});

// GET : récupérer une facture
router.get("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Identifiant invalide." });
    }

    const invoice = await Invoice.findOne({
      _id: req.params.id,
      owner: req.userId
    }).populate("client", "name email phone address city country");

    if (!invoice) {
      return res.status(404).json({ message: "Facture introuvable." });
    }

    res.json(invoice);
  } catch (error) {
    next(error);
  }
});

// POST : créer une facture
router.post("/", async (req, res, next) => {
  try {
    const {
      client,
      issueDate,
      dueDate,
      currency,
      items,
      notes
    } = req.body;

    if (!mongoose.isValidObjectId(client)) {
      return res.status(400).json({ message: "Client invalide." });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Ajoute au moins un article à la facture."
      });
    }

    const clientExists = await Client.findOne({
      _id: client,
      owner: req.userId
    });

    if (!clientExists) {
      return res.status(404).json({
        message: "Client introuvable."
      });
    }

    for (const item of items) {
      if (
        !item.description?.trim() ||
        !Number.isFinite(Number(item.quantity)) ||
        Number(item.quantity) <= 0 ||
        !Number.isFinite(Number(item.unitPrice)) ||
        Number(item.unitPrice) < 0 ||
        !Number.isFinite(Number(item.taxRate ?? 0)) ||
        Number(item.taxRate ?? 0) < 0 ||
        Number(item.taxRate ?? 0) > 100
      ) {
        return res.status(400).json({
          message: "Vérifie les descriptions, quantités, prix et taxes."
        });
      }
    }

    const cleanItems = items.map(item => ({
      description: item.description.trim(),
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
      taxRate: Number(item.taxRate || 0)
    }));

    const totals = calculateTotals(cleanItems);
    const number = await generateInvoiceNumber(req.userId);

    const invoice = await Invoice.create({
      owner: req.userId,
      client,
      number,
      issueDate: issueDate || new Date(),
      dueDate: dueDate || undefined,
      currency: currency || "EUR",
      items: cleanItems,
      ...totals,
      notes
    });

    const result = await invoice.populate("client", "name email");

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

// PATCH : modifier le statut d'une facture
router.patch("/:id/status", async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowedStatuses = [
      "draft",
      "sent",
      "paid",
      "overdue",
      "cancelled"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Statut invalide." });
    }

    const invoice = await Invoice.findOneAndUpdate(
      { _id: req.params.id, owner: req.userId },
      { status },
      { new: true, runValidators: true }
    ).populate("client", "name email");

    if (!invoice) {
      return res.status(404).json({ message: "Facture introuvable." });
    }

    res.json(invoice);
  } catch (error) {
    next(error);
  }
});

// DELETE : supprimer une facture
router.delete("/:id", async (req, res, next) => {
  try {
    const invoice = await Invoice.findOneAndDelete({
      _id: req.params.id,
      owner: req.userId
    });

    if (!invoice) {
      return res.status(404).json({ message: "Facture introuvable." });
    }

    res.json({ message: "Facture supprimée avec succès." });
  } catch (error) {
    next(error);
  }
});

// TÉLÉCHARGER UNE FACTURE EN PDF
router.get("/:id/pdf", async (req, res, next) => {
  try {
    const invoice = await Invoice.findOne({
      _id: req.params.id,
      owner: req.userId
    }).populate("client");

    if (!invoice) {
      return res.status(404).json({
        message: "Facture introuvable."
      });
    }

    generateInvoicePDF(invoice, res);

  } catch (error) {
    next(error);
  }
});


export default router;
