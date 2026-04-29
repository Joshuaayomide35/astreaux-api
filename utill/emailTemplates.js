const {
  FRONT_APP_URL,
  EMAIL_FROM,
  APP_NAME,
  EMAIL_FEEDBACK,
} = require('../config/constants');

const forgotPassword = (data) => {
  const link = `${FRONT_APP_URL}/auth/reset-password?token=${data.token}`;
  const mainText = `You recently requested to reset your password for your ${APP_NAME} account. Use the button below to reset it.`;
  const button = `<a href="${link}" class="f-fallback button button--green" target="_blank">Reset your password</a>`;
  const cleanLink = ` <p class="f-fallback sub">If you’re having trouble with the button above, copy and paste the URL below into your web browser.</p>  <a class="f-fallback sub" href="${link}">${link}</a>`;
  const message = {
    to: [
      {
        email: data.to,
      },
    ],
    from_email: EMAIL_FROM,
    subject: `Reset password for ${APP_NAME}`,
    text: `Follow the link to reset your password: ${link}`,
  };
  return {
    template_name: 'ForgotPassword',
    template_content: [
      { name: 'product_name', content: APP_NAME },
      { name: 'action_url', content: link },
      { name: 'main_text', content: mainText },
      { name: 'button', content: button },
      { name: 'clean_link', content: cleanLink },
    ],
    message,
  };
};
const resetPassword = (data) => {
  return {
    to: [
      {
        email: data.to,
      },
    ],
    from_email: EMAIL_FROM,
    subject: `Your new password for ${process.env.APP_NAME}`,
    text: `Your new password is: ${data.password}\nUse it for login ${FRONT_APP_URL}/login`,
  };
};
const greetings = (data) => {
  const message = {
    to: [
      {
        email: data.to,
      },
    ],
    from_email: EMAIL_FROM,
    subject: `AstreauxAI - Greetings`,
    text: `Hi!
Welcome to AstreauxAi!
You have just registered for the AstreauxAI service. You've entered the wonderful world of communicating with your leads and automating your sales!
The AstreauxAI team ❤️`,
  };
  return {
    template_name: 'Greetings',
    template_content: [],
    message,
  };
};
const campaignStart = (data) => {
  const { campaignName } = data;
  const message = {
    to: [
      {
        email: data.to,
      },
    ],
    from_email: EMAIL_FROM,
    subject: `AstreauxAI - Campaign Start`,
    text: `Hi!
The ${campaignName} campaign has been successfully launched! 
To view the campaign, follow the ${FRONT_APP_URL} link, log in and go to the 'Campaigns' tab and select ${campaignName} !
The AstreauxAI team ❤️`,
  };
  return {
    template_name: 'StartCampaign',
    template_content: [
      {
        name: 'product_name',
        content: APP_NAME,
      },
      { name: 'campaign_name', content: campaignName },
      { name: 'site_link', content: FRONT_APP_URL },
      { name: 'full_name', content: data.fullName },
    ],
    message,
  };
};
const campaignEnd = (data) => {
  const { campaignName } = data;
  const message = {
    to: [
      {
        email: data.to,
      },
    ],
    from_email: EMAIL_FROM,
    subject: `AstreauxAI - Campaign End`,
    text: `Hi!
The ${campaignName} campaign has been successfully ended! 
To view the campaign, follow the ${FRONT_APP_URL} link, log in and go to the 'Campaigns' tab and select ${campaignName} !
The AstreauxAI team ❤️`,
  };
  return {
    template_name: 'EndCampaign',
    template_content: [
      {
        name: 'product_name',
        content: APP_NAME,
      },
      { name: 'campaign_name', content: campaignName },
      { name: 'site_link', content: FRONT_APP_URL },
      { name: 'full_name', content: data.fullName },
    ],
    message,
  };
};

const trialStartSubscription = (data) => {
  const { to, subscriptionName, invoice } = data;
  const message = {
    to: [
      {
        email: to,
      },
    ],
    from_email: EMAIL_FROM,
    subject: `AstreauxAI - Trialing`,
    text: `Hi!
The ${subscriptionName} subscription started (free 7 days)! 
You can receive your invoice here: ${invoice}
To view your all abilities, follow the ${FRONT_APP_URL} link!
The AstreauxAI team ❤️`,
  };
  return {
    message,
  };
};
const activeStartSubscription = (data) => {
  const { to, subscriptionName, invoice } = data;
  const message = {
    to: [
      {
        email: to,
      },
    ],
    from_email: EMAIL_FROM,
    subject: `AstreauxAI - Subscription`,
    text: `Hi!
The ${subscriptionName} subscription started! 
You can receive your invoice here: ${invoice}
To view your all abilities, follow the ${FRONT_APP_URL} link!
The AstreauxAI team ❤️`,
  };
  return {
    message,
  };
};
const failedStartSubscription = (data) => {
  const { to, subscriptionName } = data;
  const message = {
    to: [
      {
        email: to,
      },
    ],
    from_email: EMAIL_FROM,
    subject: `AstreauxAI - Subscription Failed`,
    text: `Hi!
The ${subscriptionName} subscription has not been processed due to a payment error! 
To view your all abilities, follow the ${FRONT_APP_URL} link!
The AstreauxAI team ❤️`,
  };
  return {
    message,
  };
};
const cancelSubscription = (data) => {
  const { to } = data;
  const message = {
    to: [
      {
        email: to,
      },
    ],
    from_email: EMAIL_FROM,
    subject: `AstreauxAI - Subscription Canceled`,
    text: `Hi!
Your subscription was canceled! 
To view your all abilities, follow the ${FRONT_APP_URL} link!
The AstreauxAI team ❤️`,
  };
  return {
    message,
  };
};
const feedback = (data) => {
  const { user, message: text, title } = data.feedback;
  const message = {
    to: [
      {
        email: EMAIL_FEEDBACK,
      },
    ],
    from_email: EMAIL_FROM,
    subject: `AstreauxAI - Feedback (${
      user ? `${user.firstName} ${user.lastName}` : ''
    })`,
    text: `Title: ${title}\n\nText: ${text}\n\n${
      user ? `User:  ${user.firstName} ${user.lastName} (${user.email})` : ''
    }\n\nTime: ${new Date().toISOString()}`,
  };
  return {
    message,
  };
};
module.exports = {
  resetPassword,
  forgotPassword,
  greetings,
  campaignStart,
  campaignEnd,
  failedStartSubscription,
  activeStartSubscription,
  trialStartSubscription,
  cancelSubscription,
  feedback,
};
