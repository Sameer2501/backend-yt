import mongoose from "mongoose";
import { DB_NAME } from "../constant.js";
import dontenv from "dotenv";
dontenv.config()
const connectDB=async()=>{
    try{
       const conn =await mongoose.connect(`${process.env.MONGODB_URI}/${DB_NAME}`)
        console.log("MONGO CONNECTED")
        console.log(`MONGO CONNECTED: ${conn.connection.host}`)
    }
    catch(err){
        console.log("MONGO ERROR", err)
        process.exit(1)
    }
}
export default connectDB;