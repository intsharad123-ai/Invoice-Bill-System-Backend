import express from 'express'
import authMiddleware from '../middleware/auth.middleware.js'
import roleMiddleware from '../middleware/role.middleware.js'
import { createProduct, getAllProducts, searchProducts } from '../controller/product.controller.js';

const Productrouter = express.Router();

Productrouter.post("/create" , authMiddleware , roleMiddleware("admin") , createProduct);

Productrouter.get("/read" , authMiddleware , roleMiddleware("admin" , "cashier") , getAllProducts);

Productrouter.get("/search" , authMiddleware , roleMiddleware("admin", "cashier") , searchProducts);


export default Productrouter;