const { getMessagesByChatId } = require('../messages-service');
const { CHAT_MESSAGES, CHAT_SETTINGS } = require('./const');

const findSocketByChatId = (chatId, io) => {
  const { sockets } = io.sockets;

  const chatRoomSockets = [];

  sockets.forEach((socket) => {
    if (socket.rooms.has(chatId)) {
      chatRoomSockets.push(socket);
    }
  });

  return chatRoomSockets;
};

const sendSocketMessagesByChat = (chatId, io) => {
  const sockets = findSocketByChatId(chatId, io);
  if (sockets.length === 0) return;
  getMessagesByChatId(chatId).then((messages) => {
    sockets.forEach((socket) => {
      socket.emit(CHAT_MESSAGES, messages);
    });
  });
};
const sendSocketChatDataByChat = (chat, io) => {
  const chatId = chat.id;
  const sockets = findSocketByChatId(chatId, io);
  if (sockets.length === 0) return;
  sockets.forEach((socket) => {
    socket.emit(CHAT_SETTINGS, chat);
  });
};
module.exports = { sendSocketMessagesByChat, sendSocketChatDataByChat };
