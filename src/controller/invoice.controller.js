import InvoiceModel from "../models/invoice.model.js";
import CartModel from "../models/cart.model.js";
import CompanySettingsModel from "../models/companySettings.model.js";

// Helper — generate invoice number  e.g. INV-20240602-0001
const generateInvoiceNumber = async () => {
  const today = new Date();
  const datePart = today.toISOString().slice(0, 10).replace(/-/g, "");
  const count = await InvoiceModel.countDocuments();
  const serial = String(count + 1).padStart(4, "0");
  return `INV-${datePart}-${serial}`;
};

// Helper — compute totals
const computeTotals = (items, globalDiscount = 0, tax = 0) => {
  const subtotal = items.reduce((sum, item) => {
    const lineDiscount = item.unitPrice * item.quantity * (item.discount / 100);
    item.subtotal = parseFloat(
      (item.unitPrice * item.quantity - lineDiscount).toFixed(2)
    );
    return sum + item.subtotal;
  }, 0);

  const discountAmount = parseFloat(
    (subtotal * (globalDiscount / 100)).toFixed(2)
  );
  const afterDiscount = subtotal - discountAmount;
  const taxAmount = parseFloat((afterDiscount * (tax / 100)).toFixed(2));
  const total = parseFloat((afterDiscount + taxAmount).toFixed(2));

  return { subtotal: parseFloat(subtotal.toFixed(2)), discountAmount, taxAmount, total };
};

// POST /invoice/create — create invoice from cart
export const createInvoice = async (req, res) => {
  try {
    const userId = req.user.userId;

    // Fetch user's cart
    const cart = await CartModel.findOne({ user: userId }).populate("items.product");

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Cart is empty",
      });
    }

    const {
      companyName, companyEmail, companyPhone, companyAddress,
      customerName, customerEmail, customerPhone, customerAddress,
      globalDiscount = 0, tax = 0, notes = "",
    } = req.body;

    // Build items from cart
    const items = cart.items.map((cartItem) => ({
      productId:    cartItem.product._id,
      productTitle: cartItem.product.productTitle,
      category:     cartItem.product.category,
      image:        cartItem.product.image,
      unitPrice:    cartItem.product.price,
      quantity:     cartItem.quantity,
      discount:     0,
      subtotal:     0, // computed below
    }));

    const { subtotal, discountAmount, taxAmount, total } = computeTotals(
      items, globalDiscount, tax
    );

    // Auto-attach company settings if not provided in request
    const companySettings = await CompanySettingsModel.findOne();

    const invoiceNumber = await generateInvoiceNumber();

    const invoice = await InvoiceModel.create({
      invoiceNumber,
      user: userId,
      companyName:    companyName    || companySettings?.companyName    || "",
      companyEmail:   companyEmail   || companySettings?.companyEmail   || "",
      companyPhone:   companyPhone   || companySettings?.companyPhone   || "",
      companyAddress: companyAddress || companySettings?.companyAddress || "",
      customerName:   customerName   || "",
      customerEmail:  customerEmail  || "",
      customerPhone:  customerPhone  || "",
      customerAddress: customerAddress || "",
      items,
      subtotal,
      globalDiscount,
      discountAmount,
      tax,
      taxAmount,
      total,
      notes,
      status: "draft",
    });

    return res.status(201).json({
      success: true,
      message: "Invoice created successfully",
      data: invoice,
    });
  } catch (error) {
    console.error("Create Invoice Error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// GET /invoice/all — admin only — all users' invoices
export const getAllInvoices = async (req, res) => {
  try {
    const invoices = await InvoiceModel.find()
      .sort({ createdAt: -1 })
      .populate("user", "name email")
      .select("invoiceNumber companyName customerName total status createdAt user");

    return res.status(200).json({ success: true, count: invoices.length, data: invoices });
  } catch (error) {
    console.error("Get All Invoices Error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// GET /invoice/my — get all invoices of logged-in user
export const getUserInvoices = async (req, res) => {
  try {
    const invoices = await InvoiceModel.find({ user: req.user.userId })
      .sort({ createdAt: -1 })
      .select("invoiceNumber companyName customerName total status createdAt");

    return res.status(200).json({ success: true, data: invoices });
  } catch (error) {
    console.error("Get Invoices Error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// GET /invoice/:id — get single invoice (owner or admin)
export const getInvoiceById = async (req, res) => {
  try {
    const { role, userId } = req.user;

    // Admin can view any invoice, regular user only their own
    const query = role === "admin"
      ? { _id: req.params.id }
      : { _id: req.params.id, user: userId };

    const invoice = await InvoiceModel.findOne(query).populate("user", "name email");

    if (!invoice) {
      return res.status(404).json({ success: false, message: "Invoice not found" });
    }

    return res.status(200).json({ success: true, data: invoice });
  } catch (error) {
    console.error("Get Invoice Error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// PUT /invoice/:id — update invoice (edit details, discounts, tax)
export const updateInvoice = async (req, res) => {
  try {
    const { role, userId } = req.user;

    const query = role === "admin"
      ? { _id: req.params.id }
      : { _id: req.params.id, user: userId };

    const invoice = await InvoiceModel.findOne(query);

    if (!invoice) {
      return res.status(404).json({ success: false, message: "Invoice not found" });
    }

    const {
      companyName, companyEmail, companyPhone, companyAddress,
      customerName, customerEmail, customerPhone, customerAddress,
      items, globalDiscount, tax, notes,
    } = req.body;

    // Update fields
    if (companyName    !== undefined) invoice.companyName    = companyName;
    if (companyEmail   !== undefined) invoice.companyEmail   = companyEmail;
    if (companyPhone   !== undefined) invoice.companyPhone   = companyPhone;
    if (companyAddress !== undefined) invoice.companyAddress = companyAddress;
    if (customerName   !== undefined) invoice.customerName   = customerName;
    if (customerEmail  !== undefined) invoice.customerEmail  = customerEmail;
    if (customerPhone  !== undefined) invoice.customerPhone  = customerPhone;
    if (customerAddress !== undefined) invoice.customerAddress = customerAddress;
    if (notes          !== undefined) invoice.notes          = notes;

    // Recalculate if items / discounts changed
    const updatedItems    = items          ?? invoice.items;
    const updatedDiscount = globalDiscount ?? invoice.globalDiscount;
    const updatedTax      = tax            ?? invoice.tax;

    const { subtotal, discountAmount, taxAmount, total } = computeTotals(
      updatedItems, updatedDiscount, updatedTax
    );

    invoice.items          = updatedItems;
    invoice.globalDiscount = updatedDiscount;
    invoice.tax            = updatedTax;
    invoice.subtotal       = subtotal;
    invoice.discountAmount = discountAmount;
    invoice.taxAmount      = taxAmount;
    invoice.total          = total;

    await invoice.save();

    return res.status(200).json({
      success: true,
      message: "Invoice updated successfully",
      data: invoice,
    });
  } catch (error) {
    console.error("Update Invoice Error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// DELETE /invoice/:id
export const deleteInvoice = async (req, res) => {
  try {
    const invoice = await InvoiceModel.findOneAndDelete({
      _id: req.params.id,
      user: req.user.userId,
    });

    if (!invoice) {
      return res.status(404).json({ success: false, message: "Invoice not found" });
    }

    return res.status(200).json({ success: true, message: "Invoice deleted successfully" });
  } catch (error) {
    console.error("Delete Invoice Error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
