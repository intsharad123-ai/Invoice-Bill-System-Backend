import ProductModel from "../models/product.model.js";

export const createProduct = async (req, res) => {
  try {
    const {
      productTitle,
      price,
      category,
      stock,
      image,
      description,
    } = req.body;

    // Validation
    if (
      !productTitle ||
      !price ||
      !category ||
      stock === undefined ||
      !image
    ) {
      return res.status(400).json({
        success: false,
        message: "All required fields are mandatory",
      });
    }

    // Check duplicate product
    const existingProduct = await ProductModel.findOne({
      productTitle: productTitle.trim(),
    });

    if (existingProduct) {
      return res.status(409).json({
        success: false,
        message: "Product already exists",
      });
    }

    // Create Product
    const product = await ProductModel.create({
      productTitle,
      price,
      category,
      stock,
      image,
      description,
    });

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: product,
    });
  } catch (error) {
    console.error("Create Product Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const getAllProducts = async (req, res) => {
  try {
    const { status } = req.query; // "active" | "inactive" | undefined (all)

    const filter =
      status === "active"   ? { isActive: true }  :
      status === "inactive" ? { isActive: false } :
      {};

    const products = await ProductModel.find(filter).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    console.error("Get Products Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { productTitle, price, category, stock, image, description } = req.body;

    const product = await ProductModel.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // Check duplicate title — ignore current product
    if (productTitle && productTitle.trim() !== product.productTitle) {
      const existing = await ProductModel.findOne({
        productTitle: productTitle.trim(),
        _id: { $ne: id },
      });
      if (existing) {
        return res.status(409).json({
          success: false,
          message: "Product with this title already exists",
        });
      }
    }

    // Update only provided fields
    if (productTitle !== undefined) product.productTitle = productTitle.trim();
    if (price       !== undefined) product.price        = price;
    if (category    !== undefined) product.category     = category.trim();
    if (stock       !== undefined) product.stock        = stock;
    if (image       !== undefined) product.image        = image;
    if (description !== undefined) product.description  = description;

    await product.save();

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: product,
    });
  } catch (error) {
    console.error("Update Product Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const toggleProductStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await ProductModel.findById(id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    product.isActive = !product.isActive;
    await product.save();

    return res.status(200).json({
      success: true,
      message: `Product marked as ${product.isActive ? "active" : "inactive"}`,
      data: product,
    });
  } catch (error) {
    console.error("Toggle Status Error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await ProductModel.findByIdAndDelete(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    console.error("Delete Product Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const searchProducts = async (req, res) => {
  try {
    const { keyword } = req.query;

    if (!keyword) {
      return res.status(400).json({
        success: false,
        message: "Search keyword is required",
      });
    }

    const products = await ProductModel.find({
      productTitle: {
        $regex: keyword,
        $options: "i",
      },
    });

    return res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};