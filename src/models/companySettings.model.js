import mongoose from "mongoose";

const companySettingsSchema = new mongoose.Schema(
  {
    companyName:    { type: String, default: "" },
    companyEmail:   { type: String, default: "" },
    companyPhone:   { type: String, default: "" },
    companyAddress: { type: String, default: "" },
  },
  { timestamps: true }
);

const CompanySettingsModel = mongoose.model("CompanySettings", companySettingsSchema);

export default CompanySettingsModel;
