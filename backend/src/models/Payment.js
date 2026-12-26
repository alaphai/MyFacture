
import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    invoice: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Invoice",
      required: true
    },

    amount: {
      type: Number,
      required: true,
      min: 0.001
    },

    paymentDate: {
      type: Date,
      default: Date.now
    },

    method: {
      type: String,
      enum: [
        "cash",
        "bank_transfer",
        "card",
        "check",
        "mobile_money",
        "other"
      ],
      default: "cash"
    },

    reference: {
      type: String,
      trim: true
    },

    notes: {
      type: String,
      trim: true
    }
  },
  { timestamps: true }
);

paymentSchema.index({ owner: 1, createdAt: -1 });

export default mongoose.model("Payment", paymentSchema);
