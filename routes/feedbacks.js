const router = require('express').Router();
const userAuthMiddleware = require('../helpers/userAuthMiddleware');
const { saveAndSendFeedback } = require('../services/feedback-service');
/**
 * @typedef {object} FeedbackData
 * @property {string} title - Message title
 * @property {string} message - Message content
 */
/**
 * POST /api/feedbacks
 * @summary Create and send feedback
 * @tags Feedback
 * @param {FeedbackData} request.body.required - Feedback data
 * @return {string} 200 - Message indicating success or failure of sending feedback
 * @return {string} 500 - Message if sending feedback failed
 */
router.post('/', userAuthMiddleware, async (req, res) => {
  const userId = req.user.id;
  const { title, message } = req.body;
  const result = await saveAndSendFeedback(userId, title, message);
  return res
    .status(result ? 200 : 500)
    .json(result ? 'Feedback sent successfully' : 'Failed to send feedback');
});

module.exports = router;
