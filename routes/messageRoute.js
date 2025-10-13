import express from 'express';
import { protectRoute } from '../middleware/auth.js';
import { getUsersForSidebar,getMessagesForUser, markMessagesAsSeen, sendMessage } from '../controllers/messageController.js';

const messageRouter = express.Router();

messageRouter.get('/users', protectRoute, getUsersForSidebar);
messageRouter.get('/:id', protectRoute, getMessagesForUser);
messageRouter.put('/markAsSeen/:id', protectRoute, markMessagesAsSeen);
messageRouter.post('/send/:id', protectRoute, sendMessage);

export default messageRouter;
