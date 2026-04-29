const { Op } = require('sequelize');
const {
  client,
  getAvailableNumbers,
  buyNumber,
} = require('./delivery/sms/twilio-sms-API');
const { Campaign } = require('../models');
const logger = require('../config/logger');
const {
  addNumberToCampaign: associateNumberWithCampaign,
} = require('./campaign-service');

const MIN_POOL_SIZE = 5;
const DEFAULT_POOL_SIZE = process.env.DEFAULT_TWILIO_POOL_SIZE;

/**
 * Gets all phone numbers from the Twilio pool
 * @returns {Promise<Array>} - Array of all phone numbers
 */
const getTwilioNumbers = async () => {
  try {
    // Get all phone numbers owned by the account
    const ownedNumbers = await client.incomingPhoneNumbers.list();
    return ownedNumbers;
  } catch (error) {
    logger.error(`Error getting Twilio numbers: ${error}`);
    return [];
  }
};
/**
 * Extends the Twilio phone number pool by purchasing new numbers
 * @param {number} toExtendSize - Number of phone numbers to add to the pool
 * @returns {Promise<Array>} - Array of newly purchased phone numbers
 */
const extendTwilioPool = async (toExtendSize = 1) => {
  try {
    // Get available numbers to purchase
    const availableNumbers = await getAvailableNumbers('US', 'local', {
      limit: toExtendSize,
    });

    if (availableNumbers.length === 0) {
      logger.warn('No available numbers to purchase');
      return [];
    }

    // Purchase each number
    const purchasePromises = availableNumbers.map(async (number) => {
      return await buyNumber(number.phoneNumber);
    });

    const purchasedNumbers = await Promise.all(purchasePromises);

    // Filter out any failed purchases
    const successfulPurchases = purchasedNumbers.filter(
      (number) => number !== null
    );

    logger.info(
      `Extended Twilio pool with ${successfulPurchases.length} new numbers`
    );
    return successfulPurchases;
  } catch (error) {
    logger.error(`Error extending Twilio pool: ${error}`);
    return [];
  }
};

/**
 * Gets the current free phone numbers and extends the pool if needed
 * @param {Array} currentFreeNumbers - Current free phone numbers
 * @param {number} minPoolSize - Minimum size of the phone number pool
 * @returns {Promise<Array>} - Array of free phone numbers, possibly including newly purchased ones
 */
const ensureMinimumPoolSize = async (
  currentFreeNumbers,
  minPoolSize = MIN_POOL_SIZE
) => {
  try {
    // If we have enough free numbers, return them
    if (currentFreeNumbers.length >= minPoolSize) {
      return currentFreeNumbers;
    }

    // Otherwise, extend the pool
    const numbersToAdd = minPoolSize - currentFreeNumbers.length;
    logger.info(
      `Free numbers count (${currentFreeNumbers.length}) is below minimum (${minPoolSize}). Purchasing ${numbersToAdd} new numbers...`
    );

    const newNumbers = await extendTwilioPool(numbersToAdd);

    return [...currentFreeNumbers, ...newNumbers];
  } catch (error) {
    logger.error(`Error ensuring minimum pool size: ${error}`);
    return currentFreeNumbers;
  }
};

/**
 * Gets all free phone numbers from the Twilio pool
 * @param {boolean} autoExtend - Whether to automatically extend the pool if there are fewer than MIN_POOL_SIZE free numbers
 * @returns {Promise<Array>} - Array of free phone numbers
 */
const getTwilioFreeNumbers = async (autoExtend = true) => {
  try {
    // Get all phone numbers owned by the account
    const ownedNumbers = await getTwilioNumbers();

    // Get all campaigns with phone numbers
    const campaignsWithPhones = await Campaign.findAll({
      where: {
        phoneId: {
          [Op.not]: null,
        },
      },
      attributes: ['phoneId'],
    });

    // Extract phone numbers used by campaigns
    const usedPhoneNumbers = campaignsWithPhones.map(
      (campaign) => campaign.phoneId
    );

    // Filter out phone numbers that are already in use
    const freeNumbers = ownedNumbers.filter(
      (number) => !usedPhoneNumbers.includes(number.phoneNumber)
    );

    logger.info(`Found ${freeNumbers.length} free Twilio numbers`);

    // If auto-extend is enabled and we have fewer than MIN_POOL_SIZE free numbers,
    // ensure we have the minimum required pool size
    if (autoExtend) {
      return await ensureMinimumPoolSize(freeNumbers);
    }

    return freeNumbers;
  } catch (error) {
    logger.error(`Error getting free Twilio numbers: ${error}`);
    return [];
  }
};

/**
 * Creates a pool of Twilio phone numbers if the current pool size is less than the minimum required
 * @param {number} minPoolSize - Minimum size of the phone number pool
 * @returns {Promise<Array>} - Array of purchased phone numbers
 */
const createTwilioPoolIfNeed = async (minPoolSize = DEFAULT_POOL_SIZE) => {
  try {
    // Get all free numbers without auto-extension to avoid infinite recursion
    const freeNumbers = await getTwilioNumbers();

    // Ensure we have the minimum required pool size
    return await ensureMinimumPoolSize(freeNumbers, minPoolSize);
  } catch (error) {
    logger.error(`Error creating Twilio pool: ${error}`);
    return [];
  }
};

/**
 * Releases a phone number back to the pool
 * @param {string} phoneNumber - The phone number to release
 * @returns {Promise<boolean>} - True if the number was successfully released
 */
const releaseTwilioNumber = async (phoneNumber) => {
  try {
    // Find campaigns using this phone number
    const campaign = await Campaign.findOne({
      where: { phoneId: phoneNumber },
    });

    // If the number is associated with a campaign, remove the association
    if (campaign) {
      campaign.phoneId = null;
      await campaign.save();
    }

    return true;
  } catch (error) {
    logger.error(`Error releasing Twilio number: ${error}`);
    return false;
  }
};

/**
 * Changes the status of a phone number
 * @param {string} phoneNumber - The phone number to update
 * @param {string} status - The new status for the phone number
 * @returns {Promise<boolean>} - True if the status was successfully updated
 */
const changeTwilioNumberStatus = async (phoneNumber, status) => {
  try {
    // Get the phone number details
    const numbers = await client.incomingPhoneNumbers.list({ phoneNumber });

    if (numbers.length === 0) {
      logger.warn(`Phone number ${phoneNumber} not found`);
      return false;
    }

    const numberSid = numbers[0].sid;

    // Update the phone number based on the status
    if (status === 'active') {
      // For active status, we don't need to do anything special
      logger.info(`Phone number ${phoneNumber} set to active status`);
      return true;
    }
    if (status === 'inactive') {
      // For inactive status, we can update the friendlyName to indicate it's inactive
      await client.incomingPhoneNumbers(numberSid).update({
        friendlyName: `INACTIVE-${phoneNumber}`,
      });
      logger.info(`Phone number ${phoneNumber} set to inactive status`);
      return true;
    }
    logger.warn(`Invalid status: ${status}`);
    return false;
  } catch (error) {
    logger.error(`Error changing Twilio number status: ${error}`);
    return false;
  }
};

/**
 * Automatically makes all phone numbers free by removing their associations with campaigns
 * @returns {Promise<boolean>} - True if all numbers were successfully freed
 */
const automateMakeFreeNumbersByAll = async () => {
  try {
    // Get all campaigns with phone numbers
    const campaignsWithPhones = await Campaign.findAll({
      where: {
        phoneId: {
          [Op.not]: null,
        },
      },
    });

    // Release each phone number
    const releasePromises = campaignsWithPhones.map(async (campaign) => {
      campaign.phoneId = null;
      return await campaign.save();
    });

    await Promise.all(releasePromises);

    logger.info(`Freed ${campaignsWithPhones.length} phone numbers`);
    return true;
  } catch (error) {
    logger.error(`Error making all Twilio numbers free: ${error}`);
    return false;
  }
};

/**
 * Connects a phone number to a campaign
 * @param {string} phoneNumber - The phone number to connect
 * @param {string} campaignId - The ID of the campaign to connect the number to
 * @returns {Promise<boolean>} - True if the number was successfully connected to the campaign
 */
const connectNumberToCampaign = async (phoneNumber, campaignId) => {
  try {
    // Get the campaign
    const campaign = await Campaign.findByPk(campaignId);

    if (!campaign) {
      logger.warn(`Campaign ${campaignId} not found`);
      return false;
    }

    // Check if the phone number is already associated with another campaign
    const existingCampaign = await Campaign.findOne({
      where: { phoneId: phoneNumber },
    });

    if (existingCampaign && existingCampaign.id !== campaignId) {
      logger.warn(
        `Phone number ${phoneNumber} is already associated with campaign ${existingCampaign.id}`
      );
      return false;
    }

    // Associate the phone number with the campaign
    const result = await associateNumberWithCampaign(campaign, phoneNumber);

    if (result) {
      logger.info(
        `Connected phone number ${phoneNumber} to campaign ${campaignId}`
      );
    }

    return result;
  } catch (error) {
    logger.error(`Error connecting Twilio number to campaign: ${error}`);
    return false;
  }
};

module.exports = {
  createTwilioPoolIfNeed,
  getTwilioFreeNumbers,
  extendTwilioPool,
  releaseTwilioNumber,
  changeTwilioNumberStatus,
  automateMakeFreeNumbersByAll,
  connectNumberToCampaign,
};
