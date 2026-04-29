const router = require('express').Router();
const passport = require('passport');
const {
  getChatWithMessagesById,
  getAllChatsByUserId,
  changeChatControl,
  getChatsByCampaignIdWithLastMessage,
} = require('../services/chat-service');
const { getCachedSummary } = require('../services/chat-summary-cahce-service');
const { updateChatReadStatus } = require('../services/messages-service');

/**
 * @typedef {object} CampaignChatsResponse
 * @property {Array<Chat>} chats - Chats of the campaign
 * @property {Campaign} campaign - Campaign of the chats
 */
/**
 * GET /api/chats/campaign/:campaignId
 * @summary Get all chats for a campaign
 * @tags Chats
 * @param {string} campaignId.path - ID of the campaign
 * @return {CampaignChatsResponse} 200 - Chats of the campaign
 */
router.get(
  '/campaign/:campaignId',
  passport.authenticate('jwt'),
  async (req, res) => {
    const { campaignId } = req.params;
    const chats = await getChatsByCampaignIdWithLastMessage(campaignId);
    res.json(chats);
  }
);

/**
 * GET /api/chats/me
 * @summary Get chat auth user
 * @tags Chats
 * @return {Array<Chat>} 200 - Chat
 */
router.get('/me', passport.authenticate('jwt'), async (req, res) => {
  const userId = req.user.id;
  const { filterBy, value, campaignId, startDate, endDate } = req.query;
  const chats = await getAllChatsByUserId(
    userId,
    { filterBy, value },
    campaignId,
    { startDate, endDate }
  );
  res.json(chats);
});
/**
 * @typedef {object} ChatResponse
 * @property {Chat} chat - Chat information
 * @property {Array<Message>} messages - Messages of the chat
 */
/**
 * GET /api/chats/:chatId
 * @summary Get chat by id
 * @tags Chats
 * @param {string} chatId.path - ID of the chat
 * @return {ChatResponse} 200 - Chat
 * @return {object} 404 - Campaign not found
 */
router.get('/:chatId', passport.authenticate('jwt'), async (req, res) => {
  const { chatId } = req.params;
  const chat = await getChatWithMessagesById(chatId);
  if (!chat) {
    return res.status(404).json({ error: 'Chat not found' });
  }
  res.json(chat);
});

/**
 * @typedef {object} SummaryResponse
 * @property {string} summary - Chat information
 */
/**
 * GET /api/chats/:chatId/summary
 * @summary Get chat summary
 * @tags Chats
 * @param {string} chatId.path - ID of the chat
 * @return {SummaryResponse} 200 - Chat
 * @return {object} 404 - Campaign not found
 */
router.get(
  '/:chatId/summary',
  passport.authenticate('jwt'),
  async (req, res) => {
    const { chatId } = req.params;
    const summary = await getCachedSummary(chatId);
    if (!summary) {
      return res.status(404).json({ error: 'Chat not found!' });
    }
    res.json({ summary });
  }
);

/**
 * @typedef {object} ChatControlRequest
 * @property {string} control - Control [BOT, MANAGER]
 */
/**
 * GET /api/chats/:chatId/change-control
 * @summary Change control of a chat
 * @tags Chats
 * @param {ChatControlRequest} request.body.required  - Control information
 * @return {ChatResponse} 200 - Chat
 * @return {object} 400 - Invalid data
 */
router.post(
  '/:chatId/change-control',
  passport.authenticate('jwt'),
  async (req, res) => {
    const { chatId } = req.params;
    const { control } = req.body;
    const chat = await changeChatControl(chatId, control, req.io);
    if (chat) {
      res.json(chat);
    } else {
      res.status(400).json({ error: 'Invalid data' });
    }
  }
);

router.post('/:chatId/read', passport.authenticate('jwt'), async (req, res) => {
  const { chatId } = req.params;
  try {
    await updateChatReadStatus(chatId);
    res.status(200).json({ message: 'Chat read status updated successfully' });
  } catch (e) {
    res
      .status(500)
      .json({ error: `Failed to update chat read status: ${e.message}` });
  }
});

module.exports = router;
