
import { Router } from "express";
import mongoose from "mongoose";
import Payment from "../models/Payment.js";
import Invoice from "../models/Invoice.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

// Lister les paiements
router.get("/", async (req, res, next) => {
  try {
    const payments = await Payment.find({ owner: req.userId })
      .populate({
        path: "invoice",
        populate: { path: "client" }
      })
      .sort({ paymentDate: -1 });

    res.json(payments);
  } catch (error) {
    next(error);
  }
});

// Enregistrer un paiement
router.post("/", async (req, res, next) => {
  try {
    const { invoiceId, amount, paymentDate, method, reference, notes } = req.body;

    if (!mongoose.isValidObjectId(invoiceId)) {
      return res.status(400).json({ message: "Facture invalide." });
    }

    const paymentAmount = Number(amount);

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      return res.status(400).json({ message: "Le montant doit être supérieur à zéro." });
    }

    const invoice = await Invoice.findOne({
      _id: invoiceId,
      owner: req.userId
    });

    if (!invoice) {
      return res.status(404).json({ message: "Facture introuvable." });
    }

    if (["draft", "cancelled"].includes(invoice.status)) {
      return res.status(400).json({
        message: "Cette facture ne peut pas recevoir de paiement."
      });
    }

    const remaining = Math.max(0, invoice.total - invoice.amountPaid);

    if (paymentAmount > remaining + 0.001) {
      return res.status(400).json({
        message: `Le montant dépasse le solde restant (${remaining.toFixed(2)} ${invoice.currency}).`
      });
    }

    const payment = await Payment.create({
      owner: req.userId,
      invoice: invoice._id,
      amount: paymentAmount,
      paymentDate: paymentDate || new Date(),
      method,
      reference,
      notes
    });

    invoice.amountPaid = Math.min(invoice.total, invoice.amountPaid + paymentAmount);

    if (invoice.amountPaid >= invoice.total - 0.001) {
      invoice.amountPaid = invoice.total;
      invoice.status = "paid";
    } else {
      invoice.status = "partially_paid";
    }

    await invoice.save();

    const populatedPayment = await Payment.findById(payment._id)
      .populate({
        path: "invoice",
        populate: { path: "client" }
      });

    res.status(201).json(populatedPayment);
  } catch (error) {
    next(error);
  }
});

export default router;
