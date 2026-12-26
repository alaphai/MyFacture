
import { Router } from "express";
import mongoose from "mongoose";
import Quote from "../models/Quote.js";
import Client from "../models/Client.js";
import { requireAuth } from "../middleware/auth.js";
import { generateQuotePDF } from "../utils/generateQuotePDF.js";

const router = Router();

router.use(requireAuth);

// LISTER LES DEVIS
router.get("/", async (req, res, next) => {
  try {
    const quotes = await Quote.find({ owner: req.userId })
      .populate("client")
      .sort({ createdAt: -1 });

    res.json(quotes);
  } catch (error) {
    next(error);
  }
});

// CONSULTER UN DEVIS
router.get("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Identifiant invalide." });
    }

    const quote = await Quote.findOne({
      _id: req.params.id,
      owner: req.userId
    }).populate("client");

    if (!quote) {
      return res.status(404).json({ message: "Devis introuvable." });
    }

    res.json(quote);
  } catch (error) {
    next(error);
  }
});

// CRÉER UN DEVIS
router.post("/", async (req, res, next) => {
  try {
    const {
      client,
      issueDate,
      validUntil,
      currency,
      items,
      notes
    } = req.body;

    if (!mongoose.isValidObjectId(client)) {
      return res.status(400).json({ message: "Client invalide." });
    }

    const clientExists = await Client.findOne({
      _id: client,
      owner: req.userId
    });

    if (!clientExists) {
      return res.status(404).json({ message: "Client introuvable." });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Ajoute au moins un produit ou service."
      });
    }

    const cleanItems = items.map(item => ({
      description: String(item.description || "").trim(),
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
      taxRate: Number(item.taxRate || 0)
    }));

    const invalidItem = cleanItems.some(item =>
      !item.description ||
      !Number.isFinite(item.quantity) ||
      item.quantity <= 0 ||
      !Number.isFinite(item.unitPrice) ||
      item.unitPrice < 0 ||
      !Number.isFinite(item.taxRate) ||
      item.taxRate < 0 ||
      item.taxRate > 100
    );

    if (invalidItem) {
      return res.status(400).json({
        message: "Vérifie les lignes du devis."
      });
    }

    const subtotal = cleanItems.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0
    );

    const taxTotal = cleanItems.reduce(
      (sum, item) =>
        sum + item.quantity * item.unitPrice * item.taxRate / 100,
      0
    );

    const count = await Quote.countDocuments({ owner: req.userId });
    const number = `DEV-${String(count + 1).padStart(5, "0")}`;

    const quote = await Quote.create({
      owner: req.userId,
      client,
      number,
      issueDate: issueDate || new Date(),
      validUntil,
      currency: currency || "EUR",
      items: cleanItems,
      subtotal: Number(subtotal.toFixed(2)),
      taxTotal: Number(taxTotal.toFixed(2)),
      total: Number((subtotal + taxTotal).toFixed(2)),
      notes
    });

    const result = await quote.populate("client");

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});
// TÉLÉCHARGER UN DEVIS EN PDF
router.get("/:id/pdf", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Identifiant invalide." });
    }

    const quote = await Quote.findOne({
      _id: req.params.id,
      owner: req.userId
    }).populate("client");

    if (!quote) {
      return res.status(404).json({ message: "Devis introuvable." });
    }

    generateQuotePDF(quote, res);
  } catch (error) {
    next(error);
  }
});

// MODIFIER LE STATUT
router.patch("/:id/status", async (req, res, next) => {
  try {
    const allowedStatuses = [
      "draft",
      "sent",
      "accepted",
      "rejected",
      "expired"
    ];

    const { status } = req.body;

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Statut invalide." });
    }

    const quote = await Quote.findOneAndUpdate(
      { _id: req.params.id, owner: req.userId },
      { status },
      { new: true, runValidators: true }
    ).populate("client");

    if (!quote) {
      return res.status(404).json({ message: "Devis introuvable." });
    }

    res.json(quote);
  } catch (error) {
    next(error);
  }
});

// SUPPRIMER UN DEVIS
router.delete("/:id", async (req, res, next) => {
  try {
    const quote = await Quote.findOneAndDelete({
      _id: req.params.id,
      owner: req.userId
    });

    if (!quote) {
      return res.status(404).json({ message: "Devis introuvable." });
    }

    res.json({ message: "Devis supprimé avec succès." });
  } catch (error) {
    next(error);
  }
});

export default router;
