const { getChatByIdWithLeadAndCampaign } = require('../chat-service');
const { sendSocketMessagesByChat } = require('./socketHandler');
const { sendMessage } = require('../messages-service');
const { messageSenderList } = require('../../utill/const');

module.exports = async (io, socket, chatId, message) => {
  const chat = await getChatByIdWithLeadAndCampaign(chatId);
  if (!chat) return;
  const lead = chat.Lead;
  const campaign = chat.Campaign;
  const text = message.message;
  await sendMessage(
    lead,
    text,
    chat.platform,
    campaign,
    chatId,
    messageSenderList.MANAGER
  );
  sendSocketMessagesByChat(chatId, io);
};
