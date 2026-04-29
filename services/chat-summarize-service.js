const { requestOpenAiByMessages } = require('./openAI-API');
const { getMessagesByChatId } = require('./messages-service');
const { messageSenderList } = require('../utill/const');

const summaryPrompt =
  'Please provide a brief summary of the previous conversation. ' +
  'The summary should include the main topic of the conversation and its outcome. ' +
  'The summary should be concise, no longer than 150 words, and should highlight the key points discussed. ' +
  'Ensure that the summary is clear and easy to understand, avoiding technical jargon unless it is necessary for the context. ' +
  "Do not use any 'summary:' or similar words. Give us the text right away!";

const summarizeChat = async (chatId, messages) => {
  messages = messages || (await getMessagesByChatId(chatId));
  if (messages.length === 0) return null;

  const summaryRules = {
    sender: messageSenderList.MANAGER,
    text: summaryPrompt,
  };
  messages.push(summaryRules);

  return await requestOpenAiByMessages(messages);
};

module.exports = { summarizeChat };
