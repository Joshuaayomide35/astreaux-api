const { countTokens } = require('gpt-tokenizer/model/gpt-4o');

const getUTCTomorrow = () => {
  const now = new Date(new Date().toUTCString());
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();
  const currentSecond = now.getSeconds();

  const currentTime = new Date();
  currentTime.setHours(currentHour, currentMinute, currentSecond);

  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow;
};
const isObjectInENUM = (obj, array) => {
  return Object.values(array).includes(obj);
};
const calculateGPTTokensByText = (text) => {
  return countTokens(text);
};

const calculateGPTTokensByMessages = (messages) => {
  return messages.reduce((acc, message) => {
    return acc + calculateGPTTokensByText(message.content);
  }, 0);
};
const calculateGPTTokensBySendDate = (
  messages,
  initMessage,
  responseMessage
) => {
  const messagesTokenCount = messages.reduce((acc, message) => {
    return acc + calculateGPTTokensByText(message.text);
  }, 0);
  const initMessageTokenCount = calculateGPTTokensByText(initMessage.text);
  const responseMessageTokenCount = calculateGPTTokensByText(responseMessage);
  return messagesTokenCount + initMessageTokenCount + responseMessageTokenCount;
};
const isValidDate = (value) => {
  const date = value instanceof Date ? value : new Date(value);
  return date instanceof Date && !Number.isNaN(date.getTime());
};
module.exports = {
  getUTCTomorrow,
  isObjectInENUM,
  calculateGPTTokensByMessages,
  calculateGPTTokensByText,
  calculateGPTTokensBySendDate,
  isValidDate,
};
