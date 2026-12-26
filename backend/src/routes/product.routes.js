
import { Router } from "express";
import mongoose from "mongoose";
import Product from "../models/Product.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// Toutes les routes nécessitent une authentification
router.use(requireAuth);

// 1. Récupérer tous les produits
router.get("/", async (req, res, next) => {
  try {
    const products = await Product.find({
      owner: req.userId
    }).sort({ createdAt: -1 });

    res.json(products);
  } catch (error) {
    next(error);
  }
});

// 2. Récupérer un produit par son identifiant
router.get("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Identifiant du produit invalide."
      });
    }

    const product = await Product.findOne({
      _id: req.params.id,
      owner: req.userId
    });

    if (!product) {
      return res.status(404).json({
        message: "Produit introuvable."
      });
    }

    res.json(product);
  } catch (error) {
    next(error);
  }
});

// 3. Ajouter un produit
router.post("/", async (req, res, next) => {
  try {
    const {
      name,
      description,
      sku,
      unitPrice,
      currency,
      taxRate
    } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({
        message: "Le nom du produit est obligatoire."
      });
    }

    if (
      unitPrice === undefined ||
      unitPrice === "" ||
      !Number.isFinite(Number(unitPrice)) ||
      Number(unitPrice) < 0
    ) {
      return res.status(400).json({
        message: "Le prix unitaire est invalide."
      });
    }

    if (
      taxRate !== undefined &&
      taxRate !== "" &&
      (!Number.isFinite(Number(taxRate)) ||
        Number(taxRate) < 0 ||
        Number(taxRate) > 100)
    ) {
      return res.status(400).json({
        message: "Le taux de TVA doit être compris entre 0 et 100."
      });
    }

    const product = await Product.create({
      owner: req.userId,
      name: name.trim(),
      description,
      sku,
      unitPrice: Number(unitPrice),
      currency: currency || "EUR",
      taxRate: Number(taxRate || 0)
    });

    res.status(201).json(product);
  } catch (error) {
    next(error);
  }
});

// 4. Modifier un produit
router.put("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Identifiant du produit invalide."
      });
    }

    const {
      name,
      description,
      sku,
      unitPrice,
      currency,
      taxRate
    } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({
        message: "Le nom du produit est obligatoire."
      });
    }

    if (
      unitPrice === undefined ||
      unitPrice === "" ||
      !Number.isFinite(Number(unitPrice)) ||
      Number(unitPrice) < 0
    ) {
      return res.status(400).json({
        message: "Le prix unitaire est invalide."
      });
    }

    if (
      taxRate !== undefined &&
      taxRate !== "" &&
      (!Number.isFinite(Number(taxRate)) ||
        Number(taxRate) < 0 ||
        Number(taxRate) > 100)
    ) {
      return res.status(400).json({
        message: "Le taux de TVA doit être compris entre 0 et 100."
      });
    }

    const product = await Product.findOneAndUpdate(
      {
        _id: req.params.id,
        owner: req.userId
      },
      {
        name: name.trim(),
        description,
        sku,
        unitPrice: Number(unitPrice),
        currency: currency || "EUR",
        taxRate: Number(taxRate || 0)
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!product) {
      return res.status(404).json({
        message: "Produit introuvable."
      });
    }

    res.json(product);
  } catch (error) {
    next(error);
  }
});

// 5. Supprimer un produit
router.delete("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Identifiant du produit invalide."
      });
    }

    const product = await Product.findOneAndDelete({
      _id: req.params.id,
      owner: req.userId
    });

    if (!product) {
      return res.status(404).json({
        message: "Produit introuvable."
      });
    }

    res.json({
      message: "Produit supprimé avec succès."
    });
  } catch (error) {
    next(error);
  }
});

export default router;
