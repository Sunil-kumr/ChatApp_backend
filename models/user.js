import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true, // must be provided
    },
    email: {
      type: String,
      required: true,
    
    },
    password: {
      type: String,
      required: true,
    },
    bio: {
      type: String, // optional by default (no 'required' key)
      default: "",  // optional: makes it an empty string if not provided
    },
    profilePicture: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
