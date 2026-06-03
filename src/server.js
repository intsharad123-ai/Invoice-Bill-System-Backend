import app from "./app.js";
import Dbconnection from "./config/db.js";
import InvoiceModel from "./models/invoice.model.js";

const PORT = process.env.PORT;

Dbconnection();

// Fix duplicate key index error on startup
const initializeIndexes = async () => {
  try {
    // Remove old duplicate index entries and recreate index
    await InvoiceModel.collection.dropIndex("invoiceNumber_1").catch(() => {
      console.log("No existing invoiceNumber index to drop");
    });
    
    // Create fresh index
    await InvoiceModel.collection.createIndex({ invoiceNumber: 1 }, { unique: true });
    console.log("✓ Invoice indexes initialized");
  } catch (error) {
    console.warn("Index initialization warning:", error.message);
  }
};

// Wait a bit for DB connection, then initialize
setTimeout(() => {
  initializeIndexes();
}, 1000);

app.listen(PORT , () => {
    console.log(`Server running on port: ${PORT}`)
})