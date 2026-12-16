import {Router} from "express";
import {registerUser,loginUser,logoutUser,refreshTokenAccess} from "../controllers/user.controller.js";
import {verifyJWT} from "../middlewares/auth.middleware.js";
import {upload} from "../middlewares/multer.middleware.js";
const router=Router();
router.post('/register',upload.fields([{name:"avatar",maxCount:1},{name:"coverImage",maxCount:1}]),registerUser);
router.post('/login',loginUser);
router.post('/logout',verifyJWT,logoutUser);
router.post('/refresh-token',refreshTokenAccess)
export default router;