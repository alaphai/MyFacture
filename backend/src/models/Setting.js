
import mongoose from "mongoose";

const settingSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true
    },

    companyName: { type: String, trim: true, default: "" },
    logo: { type: String, default: "" },
    taxId: { type: String, trim: true, default: "" },
    email: { type: String, trim: true, default: "" },
    phone: { type: String, trim: true, default: "" },
    address: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    country: { type: String, trim: true, default: "" },

    currency: { type: String, default: "EUR" },
    taxRate: { type: Number, default: 19, min: 0, max: 100 },
    invoicePrefix: { type: String, default: "FAC" },
    quotePrefix: { type: String, default: "DEV" },
    paymentTerm: { type: Number, default: 30, min: 0, max: 365 },

    termsAndConditions: { type: String, default: "" },
    legalNotice: { type: String, default: "" },
    footerText: { type: String, default: "" },
    signature: { type: String, default: "" },

    language: { type: String, default: "fr", enum: ["fr", "en"] },
    dateFormat: { type: String, default: "DD/MM/YYYY" },
    notifications: { type: Boolean, default: true },
    darkMode: { type: Boolean, default: false }
  },
  { timestamps: true }
);

export default mongoose.model("Setting", settingSchema);
