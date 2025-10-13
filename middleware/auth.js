import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs'; // changed from 'bcrypt' to 'bcryptjs'
import User from '../models/user.js';



//middleware to protect routes
export const protectRoute = async (req, res, next) => {
    try {
        const token = req.headers.token;

        if (!token) {
            return res.status(401).json({ success: false, message: 'No token provided' });
        }
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('-password');


        if (!user) {
            return res.status(401).json({ success: false, message: 'User not found' });
        }
        req.user = user; // Attach user to request object
        next(); 
    } catch (error) {
        console.log(error.message);
        return res.status(401).json({ success: false, message: error.message });
    }
}

//control to check if user is authenticated
