const { User } = require('../models');
const { createAndSaveAuthTokens } = require('../helpers/tokens');
const logger = require('../config/logger');
const { sendGreetings } = require('./email-service');
const {
  createStripeCustomerByUserEmailAndFirstAndLastName,
} = require('./stripe-service');

const registerUser = async (
  email,
  password,
  firstName,
  lastName,
  country,
  phoneNumber,
  req
) => {
  let tokenData;
  try {
    const customer = await createStripeCustomerByUserEmailAndFirstAndLastName({
      email,
      firstName,
      lastName,
    });
    const stripeCustomerId = customer.id;
    const user = await User.scope('sensitive').create({
      email,
      password,
      firstName,
      lastName,
      country,
      phoneNumber,
      stripeCustomerId,
    });
    tokenData = await createAndSaveAuthTokens(user, req);
    try {
      await sendGreetings({ to: email });
    } catch (error) {
      logger.error(`Error sending greetings email to ${email}:`, error);
    }
  } catch (error) {
    logger.error(error);
    return error.message;
  }
  return tokenData;
};

module.exports = { registerUser };
