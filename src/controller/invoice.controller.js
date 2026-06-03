import InvoiceModel from "../models/invoice.model.js";
import CartModel from "../models/cart.model.js";
import CompanySettingsModel from "../models/companySettings.model.js";
import ProductModel from "../models/product.model.js";

// Helper — generate invoice number  e.g. INV-20260603-0001
const generateInvoiceNumber = async () => {
  const today = new Date();
  const datePart = today.toISOString().slice(0, 10).replace(/-/g, "");
  
  // Find last invoice created today
  const lastInvoice = await InvoiceModel.findOne({
    invoiceNumber: new RegExp(`^INV-${datePart}`)
  }).sort({ createdAt: -1 });
  
  let serial = 1;
  if (lastInvoice) {
    // Extract serial from last invoice number and increment
    const lastSerial = parseInt(lastInvoice.invoiceNumber.split('-')[2]);
    serial = lastSerial + 1;
  }
  
  const paddedSerial = String(serial).padStart(4, "0");
  const invoiceNumber = `INV-${datePart}-${paddedSerial}`;
  
  // Check if this invoice number already exists (failsafe)
  const existing = await InvoiceModel.findOne({ invoiceNumber });
  if (existing) {
    // Add random suffix to ensure uniqueness
    const randomSuffix = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `${invoiceNumber}-${randomSuffix}`;
  }
  
  return invoiceNumber;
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
    console.log("Creating invoice for user:", userId);

    // Fetch user's cart
    let cart = await CartModel.findOne({ user: userId });
    
    if (!cart) {
      console.log("No cart found for user:", userId);
      return res.status(400).json({
        success: false,
        message: "Cart is empty",
      });
    }

    console.log("Raw cart structure:", cart);
    console.log("Cart items count:", cart.items?.length);

    // Manually populate products for each cart item
    if (cart.items && cart.items.length > 0) {
      const populatedItems = [];
      for (const cartItem of cart.items) {
        try {
          const product = await ProductModel.findById(cartItem.product);
          
          // Check if product exists
          if (!product) {
            console.error("Product not found for cart item:", cartItem.product);
            return res.status(400).json({
              success: false,
              message: `Product not found. Please remove it from cart and try again.`,
            });
          }
          
          console.log("Product found:", product?._id, product?.productTitle);
          populatedItems.push({
            product,
            quantity: cartItem.quantity,
            _id: cartItem._id,
          });
        } catch (error) {
          console.error("Error populating product:", error);
          return res.status(400).json({
            success: false,
            message: "Error processing cart items. Please try again.",
          });
        }
      }
      cart.items = populatedItems;
    }

    console.log("Cart after manual population:", cart);
    
    if (!cart.items || cart.items.length === 0) {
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
    const items = cart.items.map((cartItem) => {
      console.log("Processing cart item:", cartItem);
      if (!cartItem.product) {
        throw new Error(`Product not found for cart item: ${cartItem._id}`);
      }
      return {
        productId:    cartItem.product._id,
        productTitle: cartItem.product.productTitle,
        category:     cartItem.product.category,
        image:        cartItem.product.image,
        unitPrice:    cartItem.product.price,
        quantity:     cartItem.quantity,
        discount:     0,
        subtotal:     0, // computed below
      };
    });

    console.log("Processed items:", items);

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

    // Clear the cart after invoice creation
    await CartModel.findOneAndUpdate(
      { user: userId },
      { items: [] },
      { new: true }
    );

    return res.status(201).json({
      success: true,
      message: "Invoice created successfully",
      data: invoice,
    });
  } catch (error) {
    console.error("Create Invoice Error:", error.message || error);
    
    // Provide specific error messages based on error type
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Invalid invoice data. Please check your input.",
        details: error.message,
      });
    }
    
    return res.status(500).json({
      success: false,
      message: "Failed to create invoice. Please try again.",
      error: error.message || "Internal Server Error",
    });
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
    const userId = req.user.userId;
    const isAdmin = req.user.role === "admin";

    // Admin can delete any invoice, users can only delete their own
    const query = { _id: req.params.id };
    if (!isAdmin) {
      query.user = userId;
    }

    const invoice = await InvoiceModel.findOneAndDelete(query);

    if (!invoice) {
      return res.status(404).json({ success: false, message: "Invoice not found" });
    }

    return res.status(200).json({ success: true, message: "Invoice deleted successfully" });
  } catch (error) {
    console.error("Delete Invoice Error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
