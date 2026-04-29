const sendMessageHandler = require('./sendMessage');
const { CONNECTION, JOIN_CHAT, SEND_MESSAGE, DISCONNECT } = require('./const');

module.exports = (io) => {
  io.on(CONNECTION, (socket) => {
    socket.on(JOIN_CHAT, (chatId) => {
      socket.join(chatId);
      socket.on(SEND_MESSAGE, (message) =>
        sendMessageHandler(io, socket, chatId, message)
      );
    });

    socket.on(DISCONNECT, () => {});
  });
};
