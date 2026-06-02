import app from "./app.js";
import Dbconnection from "./config/db.js";

const PORT = process.env.PORT;


Dbconnection()



app.listen(PORT , () => {
    console.log(`Server running on port: ${PORT}`)
})