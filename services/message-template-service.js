const logger = require('../config/logger');
const { MessageTemplate } = require('../models');

const getMessageTemplatesByUserIdAndCampaignType = async (userId, type) => {
  try {
    return await MessageTemplate.findAll({
      where: { userId, type },
    });
  } catch (err) {
    logger.error(err);
    return [];
  }
};

const createMessageTemplateByUserIdAndTypeAndNameAndText = async (
  userId,
  type,
  name,
  text
) => {
  try {
    return await MessageTemplate.create({ name, text, type, userId });
  } catch (err) {
    logger.error(err);
    return null;
  }
};

const deleteMessageTemplateById = async (messageTemplateId) => {
  try {
    return !!MessageTemplate.destroy({ where: { id: messageTemplateId } });
  } catch (err) {
    logger.error(err);
    return false;
  }
};

const updateMessageTemplateByNameAndText = async (name, text, id) => {
  try {
    await MessageTemplate.update({ name, text }, { where: { id } });
    return await MessageTemplate.findByPk(id);
  } catch (err) {
    logger.error(err);
    return null;
  }
};

module.exports = {
  deleteMessageTemplateById,
  createMessageTemplateByUserIdAndTypeAndNameAndText,
  getMessageTemplatesByUserIdAndCampaignType,
  updateMessageTemplateByNameAndText,
};
