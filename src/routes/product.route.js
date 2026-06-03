import express from 'express'
import authMiddleware from '../middleware/auth.middleware.js'
import roleMiddleware from '../middleware/role.middleware.js'
import { createProduct, getAllProducts, searchProducts, deleteProduct, updateProduct, toggleProductStatus } from '../controller/product.controller.js';

const Productrouter = express.Router();

Productrouter.post("/create",         authMiddleware, roleMiddleware("admin"),            createProduct);
Productrouter.get("/read",            authMiddleware, roleMiddleware("admin", "cashier"), getAllProducts);
Productrouter.get("/search",          authMiddleware, roleMiddleware("admin", "cashier"), searchProducts);
Productrouter.put("/update/:id",      authMiddleware, roleMiddleware("admin"),            updateProduct);
Productrouter.patch("/toggle/:id",    authMiddleware, roleMiddleware("admin"),            toggleProductStatus);
Productrouter.delete("/delete/:id",   authMiddleware, roleMiddleware("admin"),            deleteProduct);

export default Productrouter;