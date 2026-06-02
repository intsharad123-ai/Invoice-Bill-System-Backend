import express from "express";
import authMiddleware from "../middleware/auth.middleware.js";
import {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} from "../controller/cart.controller.js";

const Cartrouter = express.Router();

// All routes require authentication
Cartrouter.get("/", authMiddleware, getCart);
Cartrouter.post("/add", authMiddleware, addToCart);
Cartrouter.put("/update", authMiddleware, updateCartItem);
Cartrouter.delete("/remove", authMiddleware, removeFromCart);
Cartrouter.delete("/clear", authMiddleware, clearCart);

export default Cartrouter;
