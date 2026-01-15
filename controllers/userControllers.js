import User from '../models/user.js';
import bcrypt from 'bcryptjs';
import { generateToken } from '../lib/utils.js';
import cloudinary from '../lib/Cloudinary.js';

// SIGNUP
export const signup = async (req, res) => {
  const { email, password, fullName,bio } = req.body;
  console.log("Signup request body:", req.body);

  try {
    if (!email || !password || !fullName) {
      return res.status(400).json({ success: false, message: 'Missing required details' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Account already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      email,
      password: hashedPassword,
      fullName,
      bio: bio || "",
    });

    await newUser.save();

    // Ensure secret is set
    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET not defined in environment variables!");
      return res.status(500).json({ success: false, message: "Server misconfiguration: JWT_SECRET missing." });
    }

    const token = generateToken(newUser._id);

    // Never send password to client
    const userResponse = { ...newUser._doc };
    delete userResponse.password;

    res.status(201).json({
      success: true,
      user: userResponse,
      token,
      message: "Account created successfully",
    });

  } catch (error) {
    console.error("Signup Error:", error);
    res.status(500).json({ success: false, message: "Internal server error. Please try again later." });
  }
};

// LOGIN
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ success: false, message: "Server misconfiguration: JWT_SECRET missing." });
    }

    const token = generateToken(user._id);

    const userResponse = { ...user._doc };
    delete userResponse.password;

    res.json({ success: true, user: userResponse, token, message: "Login successful" });

  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ success: false, message: "Internal server error. Please try again later." });
  }
};

// CHECK AUTH
export const checkAuth = (req, res) => {
  if (req.user) {
    // Never include password
    const userResponse = { ...req.user._doc || req.user };
    delete userResponse.password;
    return res.status(200).json({ success: true, user: userResponse });
  } else {
    return res.status(401).json({ success: false, message: 'User not authenticated' });
  }
};

// UPDATE PROFILE
export const updateProfile = async (req, res) => {
  try {
    const { fullName, bio, profilePicture } = req.body;
    const userId = req.user._id;

    const updateData = {};

    if (fullName !== undefined) updateData.fullName = fullName;
    if (bio !== undefined) updateData.bio = bio;

    if (profilePicture) {
      const uploadedPicture = await cloudinary.uploader.upload(profilePicture, {
        folder: "profile_pictures",
        resource_type: "image",
      });

      updateData.profilePicture = uploadedPicture.secure_url;
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      updateData,
      { new: true }
    ).select("-password");

    res.status(200).json({
      success: true,
      user: updatedUser,
      message: "Profile updated successfully",
    });

  } catch (error) {
    console.error("Update Profile Error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};
