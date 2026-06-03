import express from 'express'
import dotenv from 'dotenv'
import Userrouter from './routes/user.route.js';
import Productrouter from './routes/product.route.js';
import Cartrouter from './routes/cart.route.js';
import Invoicerouter from './routes/invoice.route.js';
import CompanySettingsRouter from './routes/companySettings.route.js';
import cors from 'cors'
const app = express()
dotenv.config()

app.use(express.json());
app.use(cors());


app.use("/auth",     Userrouter);
app.use("/product",  Productrouter);
app.use("/cart",     Cartrouter);
app.use("/invoice",  Invoicerouter);
app.use("/settings", CompanySettingsRouter);

export default app;