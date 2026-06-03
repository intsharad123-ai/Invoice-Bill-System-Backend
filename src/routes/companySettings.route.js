import express from "express";
import authMiddleware from "../middleware/auth.middleware.js";
import roleMiddleware from "../middleware/role.middleware.js";
import { getCompanySettings, updateCompanySettings } from "../controller/companySettings.controller.js";

const CompanySettingsRouter = express.Router();

CompanySettingsRouter.get("/company",  authMiddleware,                         getCompanySettings);
CompanySettingsRouter.put("/company",  authMiddleware, roleMiddleware("admin"), updateCompanySettings);

export default CompanySettingsRouter;
