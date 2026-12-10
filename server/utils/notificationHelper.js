import Notification from '../models/Notification.js';
import { emitToUser } from '../config/socket.js';

export const createNotification = async ({ userId, title, message, type = 'system', link = '' }) => {
  if (!userId) return null;
  const notification = await Notification.create({
    userId,
    title,
    message,
    type,
    link,
  });
  emitToUser(userId, 'notification:new', notification);
  return notification;
};
