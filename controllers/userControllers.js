import User from '../models/user.js';
import bcrypt from 'bcryptjs';
import { generateToken } from '../lib/utils.js';
import cloudinary from '../lib/Cloudinary.js';

// SIGNUP
export const signup = async (req, res) => {
  const { email, password, fullName, bio } = req.body; // include bio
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

    const token = generateToken(newUser._id);

    res.status(201).json({
      success: true,
      user: newUser, // use consistent key "user"
      token,
      message: "Account created successfully",
    });

  } catch (error) {
    console.error(error.message);
    res.status(500).json({ success: false, message: error.message });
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

    const token = generateToken(user._id);

    res.json({ success: true, user, token, message: "Login successful" });

  } catch (error) {
    console.error(error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// CHECK AUTH
export const checkAuth = (req, res) => {
  if (req.user) {
    return res.status(200).json({ success: true, user: req.user });
  } else {
    return res.status(401).json({ success: false, message: 'User not authenticated' });
  }
};

// UPDATE PROFILE
export const updateProfile = async (req, res) => {
  try {
    const { fullName, bio, profilePicture } = req.body;
    const userId = req.user._id;

    let updatedUser;

    if (profilePicture) {
      const uploadedPicture = await cloudinary.uploader.upload(profilePicture);
      updatedUser = await User.findByIdAndUpdate(
        userId,
        { fullName, bio, profilePicture: uploadedPicture.secure_url },
        { new: true }
      );
    } else {
      updatedUser = await User.findByIdAndUpdate(
        userId,
        { fullName, bio },
        { new: true }
      );
    }

    res.json({ success: true, user: updatedUser, message: 'Profile updated successfully' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
