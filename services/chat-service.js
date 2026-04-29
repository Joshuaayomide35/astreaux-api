const { Op } = require('sequelize');
const { isUUID } = require('validator');
const { Chat, Lead, Campaign, Message, ServiceLead } = require('../models');
const {
  getCampaignLeadsByCampaignId,
  getLeadPlatformsByLead,
} = require('./campaign-leads-service');
const {
  getNeededPlatformByCampaignPlatformsAndLeadPlatforms,
  filterChat,
} = require('../utill/filter');
const logger = require('../config/logger');
const { responseTypeList } = require('../utill/const');
const { isObjectInENUM, isValidDate } = require('../utill/util');
const { sendSocketChatDataByChat } = require('./sockets/socketHandler');
const { getCachedSummary } = require('./chat-summary-cahce-service');

const createChatsByCampaign = async (campaign, leads = null) => {
  const chats = [];
  const campaignPlatforms = campaign.platforms;
  leads = leads || (await getCampaignLeadsByCampaignId(campaign.id));
  for (let i = 0; i < leads.length; i++) {
    const lead = leads[i];
    const leadPlatforms = getLeadPlatformsByLead(lead);
    const neededPlatforms =
      getNeededPlatformByCampaignPlatformsAndLeadPlatforms(
        campaignPlatforms,
        leadPlatforms
      );
    for (let j = 0; j < neededPlatforms.length; j++) {
      const platform = neededPlatforms[j];
      if (!platform) continue;
      const chat = {
        leadId: lead.id,
        campaignId: campaign.id,
        platform,
      };
      chats.push(chat);
    }
  }
  logger.info(`Creating ${chats.length} chats for campaign ${campaign.id}`);
  return Chat.bulkCreate(chats);
};
const getChatsByCampaignIdWithLastMessage = async (campaignId) => {
  try {
    const campaign = await Campaign.findOne({
      where: { id: campaignId },
      include: [
        {
          model: Chat,
          include: [
            {
              model: Lead,
            },
            {
              model: Message,
              order: [['createdAt', 'DESC']],
              required: false,
              limit: 1,
            },
          ],
          required: false,
        },
      ],
    });
    if (!campaign) {
      console.error(`Campaign by id ${campaignId} not found.`);
      return [];
    }
    const chats = campaign.dataValues.Chats;
    campaign.dataValues.Chats = undefined;
    const chatsWithLastMessage = chats.map((chat) => {
      chat.dataValues.lastMessage = chat.dataValues?.Messages[0]?.text;
      chat.dataValues.isNew = chat.dataValues?.Messages[0]?.isNew || false;
      chat.dataValues.Messages = undefined;
      return chat;
    });
    const chatsWithLastMessageAndSummary = await Promise.all(
      chatsWithLastMessage.map(async (chat) => {
        try {
          chat.dataValues.summary = await getCachedSummary(chat.id);
        } catch (e) {
          chat.dataValues.summary = 'Summary is not provided';
        }
        return chat;
      })
    );
    return { chats: chatsWithLastMessageAndSummary, campaign };
  } catch (error) {
    logger.error(`Error getting chats by chat id: ${error.message}`);
    return [];
  }
};

const getChatWithMessagesById = async (chatId) => {
  try {
    const chat = await Chat.findByPk(chatId, {
      include: [
        {
          model: Lead,
          attributes: { exclude: ['createdAt', 'updatedAt'] },
        },
        {
          model: Campaign,
          attributes: { exclude: ['createdAt', 'updatedAt'] },
        },
      ],
    });
    const messages = await Message.findAll({
      where: { chatId },
      order: [['createdAt', 'ASC']],
    });
    const isNew = messages?.some((msg) => msg.isNew) || false;
    const chatData = { ...chat.dataValues, isNew };
    return { chat: chatData, messages };
  } catch (error) {
    logger.error(`Error getting chat with messages by chat id: ${error}`);
    return null;
  }
};
const getAllChatsByUserId = async (
  userId,
  filter,
  campaignId,
  { startDate, endDate }
) => {
  if (!isValidDate(startDate) || !isValidDate(endDate))
    throw new Error('Invalid (startDate or endDate) date format');
  try {
    const findCampaignsOptions = {
      where: { userId, isHidden: false },
      attributes: ['id'],
    };

    if (campaignId && campaignId.length > 0) {
      campaignId = campaignId
        ?.split(',')
        .map((id) => id.trim())
        .filter((id) => isUUID(id));
      if (campaignId.length !== 0) findCampaignsOptions.where.id = campaignId;
    }

    const campaignsByUser = await Campaign.findAll(findCampaignsOptions);
    const campaignIds = campaignsByUser.map((campaign) => campaign.id);
    const chats = await Chat.findAll({
      where: { campaignId: campaignIds },
      include: [
        {
          model: Lead,
          attributes: { exclude: ['createdAt', 'updatedAt'] },
        },
        {
          model: Campaign,
          attributes: { exclude: ['createdAt', 'updatedAt'] },
        },
      ],
    });
    const chatIds = chats.map((chat) => chat.id);
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    const messages = await Message.findAll({
      where: {
        chatId: {
          [Op.in]: chatIds,
        },
        createdAt: {
          [Op.between]: [start, end],
        },
      },
      order: [['createdAt', 'DESC']],
      raw: true,
    });
    const filteredChats = chats.filter((chat) => {
      const chatMessages = messages.filter(
        (message) => message.chatId === chat.id
      );
      if (chatMessages.length === 0) return false;
      return filterChat(chat, chatMessages, filter);
    });
    const chatsWithLastMessages = await Promise.all(
      filteredChats.map(async (chat) => {
        chat.dataValues.lastMessage = messages.find(
          (message) => message.chatId === chat.id
        );
        chat.dataValues.isNew = chat.dataValues.lastMessage.isNew;
        try {
          chat.dataValues.summary = await getCachedSummary(chat.id);
        } catch (e) {
          chat.dataValues.summary = 'Summary is not provided';
        }
        return chat;
      })
    );
    return chatsWithLastMessages;
  } catch (error) {
    logger.error(`Error getting all chats by user id: ${error}`);
    return [];
  }
};

const changeChatControl = async (chatId, newControl, io) => {
  try {
    const chat = await Chat.findByPk(chatId);
    if (!chat) {
      return null;
    }
    const isValidControl = isObjectInENUM(newControl, responseTypeList);
    if (!isValidControl) return null;
    chat.responseType = newControl;
    const updatedChat = await chat.save();
    sendSocketChatDataByChat(updatedChat.dataValues, io);
    return chat;
  } catch (error) {
    logger.error(`Error changing chat control: ${error}`);
    return null;
  }
};

const getChatByIdWithLeadAndCampaign = async (chatId) => {
  try {
    const chat = await Chat.findByPk(chatId, {
      include: [
        {
          model: Lead,
          include: [{ model: ServiceLead, as: 'serviceLeads' }],
        },
        Campaign,
      ],
    });
    if (!chat) {
      return null;
    }
    return chat;
  } catch (error) {
    logger.error(`Error getting chat: ${error}`);
    return null;
  }
};

module.exports = {
  createChatsByCampaign,
  getChatsByCampaignIdWithLastMessage,
  getChatWithMessagesById,
  getAllChatsByUserId,
  changeChatControl,
  getChatByIdWithLeadAndCampaign,
};
