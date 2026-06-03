import express from "express";
import authMiddleware from "../middleware/auth.middleware.js";
import roleMiddleware from "../middleware/role.middleware.js";
import {
  createInvoice,
  getUserInvoices,
  getAllInvoices,
  getInvoiceById,
  updateInvoice,
  deleteInvoice,
} from "../controller/invoice.controller.js";

const Invoicerouter = express.Router();

Invoicerouter.post("/create",  authMiddleware,                              createInvoice);
Invoicerouter.get("/all",      authMiddleware, roleMiddleware("admin"),      getAllInvoices);
Invoicerouter.get("/my",       authMiddleware,                              getUserInvoices);
Invoicerouter.get("/:id",      authMiddleware,                              getInvoiceById);
Invoicerouter.put("/:id",      authMiddleware,                              updateInvoice);
Invoicerouter.delete("/:id",   authMiddleware,                              deleteInvoice);

export default Invoicerouter;
