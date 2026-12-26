
import { Router } from "express";
import Setting from "../models/Setting.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

// Récupérer les paramètres de l'utilisateur
router.get("/", async (req, res, next) => {
  try {
    let settings = await Setting.findOne({ owner: req.userId });

    if (!settings) {
      settings = await Setting.create({ owner: req.userId });
    }

    res.json(settings);
  } catch (error) {
    next(error);
  }
});

// Enregistrer ou modifier les paramètres
router.put("/", async (req, res, next) => {
  try {
    const allowedFields = [
      "companyName",
      "logo",
      "taxId",
      "email",
      "phone",
      "address",
      "city",
      "country",
      "currency",
      "taxRate",
      "invoicePrefix",
      "quotePrefix",
      "paymentTerm",
      "termsAndConditions",
      "legalNotice",
      "footerText",
      "signature",
      "language",
      "dateFormat",
      "notifications",
      "darkMode"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const settings = await Setting.findOneAndUpdate(
      { owner: req.userId },
      { $set: updates, $setOnInsert: { owner: req.userId } },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    res.json({
      message: "Paramètres enregistrés avec succès.",
      settings
    });
  } catch (error) {
    next(error);
  }
});

export default router;
