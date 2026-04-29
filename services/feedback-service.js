const { Feedback } = require('../models');
const { sendFeedbackNotification } = require('./email-service');

const saveAndSendFeedback = async (userId, title, message) => {
  const createdFeedback = await Feedback.create({ userId, title, message });
  const createdFeedbackWithUser = await Feedback.findByPk(createdFeedback.id, {
    include: ['user'],
  });
  return await sendFeedbackNotification({ feedback: createdFeedbackWithUser });
};

module.exports = { saveAndSendFeedback };
