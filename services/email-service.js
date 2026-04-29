const client = require('@mailchimp/mailchimp_transactional')(
  process.env.MAILCHIMP_API_KEY
);
const {
  resetPassword,
  forgotPassword,
  greetings,
  campaignStart,
  campaignEnd,
  trialStartSubscription,
  activeStartSubscription,
  failedStartSubscription,
  cancelSubscription,
  feedback,
} = require('../utill/emailTemplates');

const sendMessage = async (params) => {
  let res = true;
  if (!params.template_name) {
    params = params.message;
  }
  try {
    const status = await client.messages.send({ message: { ...params } });
    res = status && status.length > 0 && status[0].status === 'sent';
  } catch (err) {
    res = false;
  }
  return res;
};
const sendTemplateMessage = async (params) => {
  let res = true;
  try {
    const status = await client.messages.sendTemplate(params);
    res = status && status.length > 0 && status[0].status === 'sent';
  } catch (err) {
    res = false;
  }
  return res;
};
const sendForgotPassword = async (data) => {
  // data - {to, token}
  return sendTemplateMessage(forgotPassword(data));
};
const sendGreetings = async (data) => {
  // data - {to}
  return sendTemplateMessage(greetings(data));
};
const sendCampaignStart = async (data) => {
  // data - {to, campaignName, fullName}
  return sendTemplateMessage(campaignStart(data));
};
const sendCampaignEnd = async (data) => {
  // data - {to, campaignName, fullName}
  return sendTemplateMessage(campaignEnd(data));
};
const sendResetPassword = async (data) => {
  // data - {to, token}
  return sendMessage(resetPassword(data));
};
const sendTrialStart = async (data) => {
  // data - {to, token}
  return sendMessage(trialStartSubscription(data));
};
const sendPaymentSuccessNotification = async (data) => {
  // data - {to, token}
  return sendMessage(activeStartSubscription(data));
};
const sendFailedPaymentSuccessNotification = async (data) => {
  // data - {to, token}
  return sendMessage(failedStartSubscription(data));
};
const sendCanceledSubscriptionNotification = async (data) => {
  // data - {to, token}
  return sendMessage(cancelSubscription(data));
};
const sendFeedbackNotification = async (data) => {
  // data - {to, token}
  return sendMessage(feedback(data));
};

module.exports = {
  sendMessage,
  sendForgotPassword,
  sendResetPassword,
  sendTemplateMessage,
  sendGreetings,
  sendCampaignStart,
  sendCampaignEnd,
  sendTrialStart,
  sendPaymentSuccessNotification,
  sendCanceledSubscriptionNotification,
  sendFailedPaymentSuccessNotification,
  sendFeedbackNotification,
};
