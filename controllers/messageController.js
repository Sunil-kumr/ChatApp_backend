import User from "../models/user.js";
import Message from "../models/message.js";
import cloudinary from "../lib/Cloudinary.js";
import { io, userSocketMap } from "../server.js";

/* ================= GET USERS FOR SIDEBAR ================= */
export const getUsersForSidebar = async (req, res) => {
  try {
    const myId = req.user._id;

    // Get all users except logged-in user
    const users = await User.find({ _id: { $ne: myId } }).select("-password");

    // Count unseen messages from each user
    const unseenMessagesCount = {};

    await Promise.all(
      users.map(async (user) => {
        const count = await Message.countDocuments({
          senderId: user._id,
          receiverId: myId,
          seen: false,
        });

        if (count > 0) {
          unseenMessagesCount[user._id] = count;
        }
      })
    );

    res.json({
      success: true,
      users,
      unseenMessagesCount,
    });
  } catch (error) {
    console.error("getUsersForSidebar error:", error.message);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* ================= GET MESSAGES FOR USER ================= */
export const getMessagesForUser = async (req, res) => {
  try {
    const myId = req.user._id;
    const selectedUserId = req.params.id;

    const messages = await Message.find({
      $or: [
        { senderId: myId, receiverId: selectedUserId },
        { senderId: selectedUserId, receiverId: myId },
      ],
    }).sort({ createdAt: 1 });

    // Mark unseen messages as seen
    await Message.updateMany(
      {
        senderId: selectedUserId,
        receiverId: myId,
        seen: false,
      },
      { $set: { seen: true } }
    );

    const user = await User.findById(selectedUserId).select("-password");

    res.json({
      success: true,
      messages,
      user,
    });
  } catch (error) {
    console.error("getMessagesForUser error:", error.message);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* ================= MARK MESSAGE AS SEEN ================= */
export const markMessagesAsSeen = async (req, res) => {
  try {
    const messageId = req.params.id;

    await Message.findByIdAndUpdate(messageId, {
      $set: { seen: true },
    });

    res.json({
      success: true,
      message: "Message marked as seen",
    });
  } catch (error) {
    console.error("markMessagesAsSeen error:", error.message);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* ================= SEND MESSAGE ================= */
export const sendMessage = async (req, res) => {
  try {
    const senderId = req.user._id;
    const receiverId = req.params.id;
    const { text, image } = req.body;

    let imageUrl = "";

    // ✅ Base64 image upload
    if (image && image.startsWith("data:image")) {
      const uploaded = await cloudinary.uploader.upload(image, {
        folder: "chat_images",
      });
      imageUrl = uploaded.secure_url;
    }

    const newMessage = await Message.create({
      senderId,
      receiverId,
      text: text || "",
      image: imageUrl,
      seen: false,
    });

    // socket emit
    const receiverSocketId = userSocketMap[receiverId];
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("newMessage", newMessage);
    }

    res.json({
      success: true,
      message: newMessage,
    });
  } catch (error) {
    console.error("sendMessage error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

