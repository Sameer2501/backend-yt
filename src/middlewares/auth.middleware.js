import ApiError from "../utils/apiError.js";
import jwt from 'jsonwebtoken'
import {asyncHandler} from "../utils/asyncHandler.js";
import {User} from "../models/user.model.js";
export const verifyJWT=asyncHandler(async(req,res,next)=>{
    try{
        const token=req.cookies?.accessToken || req.headers?.("Authorization")?.replace("Bearer ","")
    if(!token){
        throw new ApiError("Unauthorized request",401)
    }
    const decodedToken=jwt.verify(token,process.env.ACCESS_TOKEN_SECRET)
    const user=await User.findById(decodedToken._id).select("-password -refreshToken")
    if(!user){
        throw new ApiError("User not found",404)
    }
    req.user=user
    next();
    }
    catch(err){
        throw new ApiError("Unauthorized request",401)
    }
})