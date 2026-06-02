import express from 'express'
import dotenv from 'dotenv'
import Userrouter from './routes/user.route.js';
import Productrouter from './routes/product.route.js';
import cors from 'cors'
const app = express()
dotenv.config()


app.use(express.json());
app.use(cors());

app.use("/auth" , Userrouter);
app.use("/product" , Productrouter);

export default app;