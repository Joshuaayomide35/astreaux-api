const { OpenAI } = require('openai');
const { mapOpenAIRoleBySender } = require('../utill/mapper');
const { GPT_MODEL } = require('../config/constants');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const requestOpenAiByMessages = async (
  messages,
  initialBotMessageWithRules
) => {
  if (initialBotMessageWithRules) {
    messages.unshift(initialBotMessageWithRules);
  }
  const botMessages = messages.map((message) => {
    const role = mapOpenAIRoleBySender(message.sender);
    const content = message.text;
    return { role, content };
  });
  const completion = await openai.chat.completions.create({
    messages: botMessages,
    model: GPT_MODEL,
  });

  let message = completion.choices[0].message.content;
  message += '\nText HELP for help, STOP to cancel.';
  message += '\nPowered by AI.';
  return message;
};

module.exports = {
  requestOpenAiByMessages,
};
