import express from "express";
import { createUser, loginUser } from "../controller/user.controller.js";

const Userrouter = express.Router();

Userrouter.post("/signup", createUser);

Userrouter.post("/login", loginUser);

export default Userrouter;