
import mongoose from "mongoose";

const itemSchema = new mongoose.Schema(
  {
    description: {
      type: String,
      required: true,
      trim: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 0.001
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0
    },
    taxRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    }
  },
  { _id: false }
);

const quoteSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Client",
      required: true
    },
    number: {
      type: String,
      required: true
    },
    issueDate: {
      type: Date,
      default: Date.now
    },
    validUntil: Date,
    currency: {
      type: String,
      default: "EUR",
      uppercase: true
    },
    items: {
      type: [itemSchema],
      validate: v => v.length > 0
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0
    },
    taxTotal: {
      type: Number,
      required: true,
      min: 0
    },
    total: {
      type: Number,
      required: true,
      min: 0
    },
    status: {
      type: String,
      enum: ["draft", "sent", "accepted", "rejected", "expired"],
      default: "draft"
    },
    notes: String
  },
  { timestamps: true }
);

quoteSchema.index({ owner: 1, number: 1 }, { unique: true });

export default mongoose.model("Quote", quoteSchema);
