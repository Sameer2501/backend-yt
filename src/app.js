import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
const app = express();
app.use(cors({
    origin: 'http://localhost:5173',
    credentials: true
}
));
app.use(express.json({limit:'50kb'}));
//to encode url
app.use(express.urlencoded({extended:true,limit:'50kb'}));
//this is for serving static files like images, css, js etc. from the public folder. So that we can access them from the frontend.
app.use(express.static('public'));
//this is for parsing cookies from the request headers. So that we can access them in our routes.
app.use(cookieParser());
app.get('/',(req,res)=>{
    res.status(200).json({
        message:"ok"
    })
})
//routes
import userRoutes from './routes/user.routes.js';
app.use('/api/users',userRoutes);
export default app;