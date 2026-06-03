import mongoose from "mongoose";

const invoiceItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  productTitle: { type: String, required: true },
  category:     { type: String, required: true },
  image:        { type: String },
  unitPrice:    { type: Number, required: true },
  quantity:     { type: Number, required: true, min: 1 },
  discount:     { type: Number, default: 0, min: 0, max: 100 }, // percentage
  subtotal:     { type: Number, required: true },
});

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Company / Biller Info
    companyName:    { type: String, default: "InvoiceApp Co." },
    companyEmail:   { type: String, default: "" },
    companyPhone:   { type: String, default: "" },
    companyAddress: { type: String, default: "" },

    // Customer Info
    customerName:    { type: String, default: "" },
    customerEmail:   { type: String, default: "" },
    customerPhone:   { type: String, default: "" },
    customerAddress: { type: String, default: "" },

    items: [invoiceItemSchema],

    subtotal:        { type: Number, required: true }, // sum before global discount
    globalDiscount:  { type: Number, default: 0 },     // % on total
    discountAmount:  { type: Number, default: 0 },
    tax:             { type: Number, default: 0 },      // % GST/tax
    taxAmount:       { type: Number, default: 0 },
    total:           { type: Number, required: true },

    notes:  { type: String, default: "" },
    status: {
      type: String,
      enum: ["draft", "finalized"],
      default: "draft",
    },
  },
  { timestamps: true }
);

const InvoiceModel = mongoose.model("Invoice", invoiceSchema);

export default InvoiceModel;
