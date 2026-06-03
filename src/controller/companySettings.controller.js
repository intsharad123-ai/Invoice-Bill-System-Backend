import CompanySettingsModel from "../models/companySettings.model.js";

// GET /settings/company — anyone authenticated can read
export const getCompanySettings = async (req, res) => {
  try {
    // Always return the single document (create if not exists)
    let settings = await CompanySettingsModel.findOne();
    if (!settings) {
      settings = await CompanySettingsModel.create({});
    }

    return res.status(200).json({ success: true, data: settings });
  } catch (error) {
    console.error("Get Company Settings Error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// PUT /settings/company — admin only
export const updateCompanySettings = async (req, res) => {
  try {
    const { companyName, companyEmail, companyPhone, companyAddress } = req.body;

    let settings = await CompanySettingsModel.findOne();
    if (!settings) {
      settings = await CompanySettingsModel.create({});
    }

    if (companyName    !== undefined) settings.companyName    = companyName;
    if (companyEmail   !== undefined) settings.companyEmail   = companyEmail;
    if (companyPhone   !== undefined) settings.companyPhone   = companyPhone;
    if (companyAddress !== undefined) settings.companyAddress = companyAddress;

    await settings.save();

    return res.status(200).json({
      success: true,
      message: "Company settings updated successfully",
      data: settings,
    });
  } catch (error) {
    console.error("Update Company Settings Error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
