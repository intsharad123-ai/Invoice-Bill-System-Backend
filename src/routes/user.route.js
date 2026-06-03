import express from "express";
import authMiddleware from "../middleware/auth.middleware.js";
import roleMiddleware from "../middleware/role.middleware.js";
import { createUser, loginUser, getAllUsers, deleteUser } from "../controller/user.controller.js";

const Userrouter = express.Router();

Userrouter.post("/signup",        createUser);
Userrouter.post("/login",         loginUser);
Userrouter.get("/all",            authMiddleware, roleMiddleware("admin"), getAllUsers);
Userrouter.delete("/delete/:id",  authMiddleware, roleMiddleware("admin"), deleteUser);

export default Userrouter;
