const passport = require('passport');
const router = require('express').Router();
const logger = require('../config/logger');
const {
  createMessageTemplateByUserIdAndTypeAndNameAndText,
  deleteMessageTemplateById,
  getMessageTemplatesByUserIdAndCampaignType,
  updateMessageTemplateByNameAndText,
} = require('../services/message-template-service');
const { isValidMessageTemplateType } = require('../utill/validator');
const { messageTemplateTypes } = require('../utill/const');
/**
 * GET /api/mt/type/:type
 * @summary Get all users message templates by type
 * @tags Campaign message templates
 * @param {string} type.path - Type [CONVERT_ON_THE_SPOT, SEND_REMINDER_MESSAGE, NURTURE_LEAD_TO_APPOINTMENT]
 * @return {Array<MessageTemplate>} 200 - List of message templates
 */
router.get('/type/:type', passport.authenticate('jwt'), async (req, res) => {
  const userId = req.user.id;
  const { type } = req.params;
  const isValidType = isValidMessageTemplateType(type);
  if (isValidType) {
    try {
      const messageTemplates = await getMessageTemplatesByUserIdAndCampaignType(
        userId,
        type
      );
      res.json(messageTemplates);
    } catch (err) {
      logger.error(err);
      res.json([]);
    }
  } else {
    res
      .status(400)
      .json(`Invalid type. Can be only ${Object.values(messageTemplateTypes)}`);
  }
});
/**
 * @typedef {object} MessageTemplateCreateRequest
 * @property {string} name
 * @property {string} text
 */

/**
 * POST /api/mt/type/:type
 * @summary Create users message templates by type
 * @tags Campaign message templates
 * @param {string} type.path - Type [CONVERT_ON_THE_SPOT, SEND_REMINDER_MESSAGE, NURTURE_LEAD_TO_APPOINTMENT]
 * @param {MessageTemplateCreateRequest} request.body - Message Template Data
 * @return {MessageTemplate} 200 - Created message template
 */
router.post('/type/:type', passport.authenticate('jwt'), async (req, res) => {
  const userId = req.user.id;
  const { type } = req.params;
  const { name, text } = req.body;
  const isValidType = isValidMessageTemplateType(type);
  if (isValidType) {
    try {
      const createdMessageTemplate =
        await createMessageTemplateByUserIdAndTypeAndNameAndText(
          userId,
          type,
          name,
          text
        );
      res.json(createdMessageTemplate);
    } catch (err) {
      logger.error(err);
      res.status(500).json('Creating error!');
    }
  } else {
    res
      .status(400)
      .json(`Invalid type. Can be only ${Object.values(messageTemplateTypes)}`);
  }
});

/**
 * PATCH /api/mt/:messageTemplateId
 * @summary Update users message templates by id
 * @tags Campaign message templates
 * @param {string} messageTemplateId.path - Message template id
 * @param {MessageTemplateCreateRequest} request.body - Message Template Data
 * @return {MessageTemplate} 200 - Created message template
 */
router.patch(
  '/:messageTemplateId',
  passport.authenticate('jwt'),
  async (req, res) => {
    const { name, text } = req.body;
    const { messageTemplateId } = req.params;
    try {
      const createdMessageTemplate = await updateMessageTemplateByNameAndText(
        name,
        text,
        messageTemplateId
      );
      res.json(createdMessageTemplate);
    } catch (err) {
      logger.error(err);
      res.status(500).json('Creating error!');
    }
  }
);
/**
 * DELETE /api/mt/:messageTemplateId
 * @summary Update users message templates by id
 * @tags Campaign message templates
 * @param {string} messageTemplateId.path - Message template id
 * @return {boolean} 200 - isDeleted
 */
router.delete(
  '/:messageTemplateId',
  passport.authenticate('jwt'),
  async (req, res) => {
    const { messageTemplateId } = req.params;
    try {
      const isDeleted = await deleteMessageTemplateById(messageTemplateId);
      res.json(isDeleted);
    } catch (err) {
      logger.error(err);
      res.json(false);
    }
  }
);
module.exports = router;
