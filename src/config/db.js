import mongoose from 'mongoose'

const Dbconnection = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI).then(() => {
            console.log("Db connected")
        })
    } catch (error) {
        console.log(error)
    }
}

export default Dbconnection;