import express from "express";
import { signup, login, updateProfile ,checkAuth } from "../controllers/userControllers.js";
import { protectRoute } from "../middleware/auth.js";

const userRouter = express.Router();

userRouter.post("/signup", signup);
userRouter.post("/login", login);
userRouter.put("/updateProfile", protectRoute, updateProfile);
userRouter.get("/check", protectRoute, checkAuth); // Uncomment if checkAuth is defined

// Import user-related rou  

export default userRouter; 