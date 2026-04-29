const {
  TWILIO_ASID,
  TWILIO_AUTH_TOKEN,
  TWILIO_CAMPAIGN_SID,
  BASE_TWILIO_WEBHOOK,
} = require('../../../config/constants');
const logger = require('../../../config/logger');
const { normalizePhoneNumber } = require('../../../utill/mapper');
const client = require('twilio')(TWILIO_ASID, TWILIO_AUTH_TOKEN);

const sendSms = async (from, to, body) => {
  try {
    to = normalizePhoneNumber(to);
    const message = await client.messages.create({
      from,
      to,
      body,
    });
    logger.info(`Message sent: ${message.sid}`);
    if (message.sid) {
      return message;
    }
    return null;
  } catch (error) {
    logger.error(`Error sending SMS: ${error}`);
    return null;
  }
};
const updateNumberWebhooks = async (
  phoneNumberSid,
  smsUrl = BASE_TWILIO_WEBHOOK,
  voiceUrl = BASE_TWILIO_WEBHOOK
) => {
  try {
    const updatedNumber = await client
      .incomingPhoneNumbers(phoneNumberSid)
      .update({
        smsUrl,
        voiceUrl,
      });
    logger.info(`Number updated with new webhooks: ${phoneNumberSid}`);
    return updatedNumber;
  } catch (error) {
    logger.error(`Error updating number webhooks: ${error}`);
    throw error;
  }
};
const sendGroupSms = async (from, recipients, body) => {
  try {
    const promises = recipients.map(async (to) => {
      const message = await client.messages.create({
        from,
        to,
        body,
      });
      logger.info(`Message sent to ${to}: ${message.sid}`);
      return message;
    });

    return await Promise.all(promises);
  } catch (error) {
    logger.error(`Error sending group SMS: ${error}`);
    throw error;
  }
};
const addNumberToCampaign = async (
  phoneNumberSid,
  campaignSid = TWILIO_CAMPAIGN_SID
) => {
  try {
    try {
      const phoneNumber = await client.messaging.v1
        .services(campaignSid)
        .phoneNumbers.create({
          phoneNumberSid,
        });
      logger.info(
        `Number associated with twilio campaign: ${phoneNumberSid}\n${JSON.stringify(
          phoneNumber
        )}`
      );
      return !!phoneNumber.phoneNumber;
    } catch (err) {
      logger.error(`Error fetching number details: ${err}`);
      return false;
    }
  } catch (error) {
    logger.error(`Error associating number with campaign: ${error}`);
    throw error;
  }
};
const buyNumber = async (phoneNumber) => {
  try {
    const purchasedNumber = await client.incomingPhoneNumbers.create({
      phoneNumber,
    });
    await addNumberToCampaign(purchasedNumber.sid);
    await updateNumberWebhooks(purchasedNumber.sid);
    logger.info(`Number purchased: ${purchasedNumber.sid}`);
    return purchasedNumber;
  } catch (error) {
    logger.error(`Error purchasing number: ${error}`);
    return null;
  }
};

const sellNumber = async (phoneNumberSid) => {
  try {
    const response = await client.incomingPhoneNumbers(phoneNumberSid).remove();
    logger.info(`Number released: ${phoneNumberSid}`);
    return response;
  } catch (error) {
    logger.error(`Error releasing number: ${error}`);
    throw error;
  }
};

async function getAvailableNumbers(
  countryCode = 'US',
  type = 'local',
  options = {}
) {
  try {
    let numbers;
    switch (type) {
      case 'local':
        numbers = await client
          .availablePhoneNumbers(countryCode)
          .local.list(options);
        break;
      case 'mobile':
        numbers = await client
          .availablePhoneNumbers(countryCode)
          .mobile.list(options);
        break;
      case 'tollFree':
        numbers = await client
          .availablePhoneNumbers(countryCode)
          .tollFree.list(options);
        break;
      default:
        throw new Error(
          'Invalid type. Valid types are: local, mobile, tollFree.'
        );
    }
    return numbers.filter(
      (number) => number.capabilities.SMS === true && number.beta === false
    );
  } catch (error) {
    logger.error(`Error fetching available numbers: ${error}`);
    return [];
  }
}

module.exports = {
  sendSms,
  sendGroupSms,
  buyNumber,
  sellNumber,
  getAvailableNumbers,
  addNumberToCampaign,
  client,
};
