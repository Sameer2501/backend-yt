import {Router} from "express";

import {registerUser,
    loginUser,
    logoutUser,
    refreshTokenAccess,
    changeCurrPassword,
    getCurrentUser,
    updateAccount,
    updateAvatar,
    updateUserCoverImage,
    getUserChannelProfile,
    getWatchHistory
} from "../controllers/user.controller.js";
import {verifyJWT} from "../middlewares/auth.middleware.js";
import {upload} from "../middlewares/multer.middleware.js";
const router=Router();
router.post('/register',upload.fields([{name:"avatar",maxCount:1},{name:"coverImage",maxCount:1}]),registerUser);
router.post('/login',loginUser);
router.post('/logout',verifyJWT,logoutUser);
router.post('/refresh-token',refreshTokenAccess)
router.post('/change-password',verifyJWT,changeCurrPassword)
router.get('/current-user',verifyJWT,getCurrentUser);
router.patch('/update-account',verifyJWT,updateAccount);
router.patch('/avatar',verifyJWT,upload.single('avatar'),updateAvatar)
router.patch('/cover-image',verifyJWT,upload.single('coverImage'),updateUserCoverImage)
router.get('/c/:username',verifyJWT,getUserChannelProfile)
router.get('/history',verifyJWT,getWatchHistory)
export default router;