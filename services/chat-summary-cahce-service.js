const { ChatSummaryCache } = require('../models');
const { getMessagesByChatId } = require('./messages-service');
const logger = require('../config/logger');
const { summarizeChat } = require('./chat-summarize-service');

const createChatSummaryCache = async (chatId, messages, lastMessageDate) => {
  try {
    const newSummary = await summarizeChat(chatId, messages);

    const cache = await ChatSummaryCache.findOne({ where: { chatId } });

    if (cache) {
      await ChatSummaryCache.update(
        {
          lastMessageDate,
          summaryText: newSummary,
        },
        { where: { chatId } }
      );
    } else {
      await ChatSummaryCache.create({
        chatId,
        lastMessageDate,
        summaryText: newSummary,
      });
    }

    return newSummary;
  } catch (e) {
    logger.error(`createChatSummaryCache Error: ${e.message}`, e);
    return null;
  }
};

const getCachedSummary = async (chatId) => {
  try {
    let summary = 'Empty chat summary';
    const cache = await ChatSummaryCache.findOne({ where: { chatId } });
    const messages = await getMessagesByChatId(chatId, 'DESC', true);
    if (messages.length > 0) {
      const lastMessage = messages[0];
      const lastMessageCreationDate = new Date(lastMessage.createdAt);
      if (!cache) {
        summary = await createChatSummaryCache(
          chatId,
          messages,
          lastMessageCreationDate
        );
      } else {
        const cacheMessageDate = new Date(cache.lastMessageDate);
        // eslint-disable-next-line max-depth
        if (cacheMessageDate.getTime() < lastMessageCreationDate.getTime()) {
          summary = await createChatSummaryCache(
            chatId,
            messages,
            lastMessageCreationDate
          );
        } else {
          summary = cache.summaryText;
        }
      }
    }
    return summary;
  } catch (e) {
    logger.error(`getCachedSummary Error: ${e}`);
  }
  return null;
};

module.exports = { getCachedSummary };
