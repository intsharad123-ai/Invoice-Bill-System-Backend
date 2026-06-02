import express from 'express'
import dotenv from 'dotenv'
import Userrouter from './routes/user.route.js';
import Productrouter from './routes/product.route.js';
const app = express()
dotenv.config()


app.use(express.json());

app.use("/auth" , Userrouter);
app.use("/product" , Productrouter);

export default app;