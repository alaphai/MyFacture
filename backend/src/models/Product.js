import mongoose from "mongoose";
const productSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true, trim: true },
  description: String,
  sku: String,
  unitPrice: { type: Number, required: true, min: 0 },
  currency: { type: String, default: "EUR", uppercase: true, minlength: 3, maxlength: 3 },
  taxRate: { type: Number, default: 0, min: 0, max: 100 }
}, { timestamps: true });
export default mongoose.model("Product", productSchema);
