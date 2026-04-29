const { TwilioPhone, Campaign } = require('../models');
const { client } = require('./delivery/sms/twilio-sms-API');
const logger = require('../config/logger');

/**
 * Syncs phone data from Twilio to the local database
 * @param {boolean} updateStatus - Whether to update the status of phone numbers
 * @returns {Promise<Array>} - Array of synced phone numbers
 */
const syncPhoneData = async (updateStatus = false) => {
  try {
    // Get all phone numbers from Twilio
    const twilioNumbers = await client.incomingPhoneNumbers.list();

    // Get all phone numbers from the database
    const dbPhones = await TwilioPhone.findAll();

    // Map of existing phone numbers in the database
    const dbPhonesMap = dbPhones.reduce((map, phone) => {
      map[phone.phoneNumber] = phone;
      return map;
    }, {});

    // Create a map of phone numbers from Twilio for quick lookup
    const twilioNumbersMap = twilioNumbers.reduce((map, number) => {
      map[number.phoneNumber] = number;
      return map;
    }, {});

    // Mark phones as sold if they're in our database but not in Twilio's response
    if (updateStatus) {
      const soldPromises = dbPhones
        .filter(
          (phone) =>
            !twilioNumbersMap[phone.phoneNumber] && phone.status !== 'sold'
        )
        .map(async (phone) => {
          phone.status = 'sold';
          phone.lastSyncDate = new Date();
          await phone.save();
          logger.info(
            `Marked phone number ${phone.phoneNumber} as sold because it's no longer in Twilio`
          );
          return phone;
        });

      await Promise.all(soldPromises);
    }

    // Process each Twilio number
    const syncPromises = twilioNumbers.map(async (twilioNumber) => {
      const { phoneNumber } = twilioNumber;
      const existingPhone = dbPhonesMap[phoneNumber];

      // Check if the phone is assigned to a campaign
      const campaign = await Campaign.findOne({
        where: { phoneId: phoneNumber },
      });

      // Determine the status
      let status = 'available';
      if (campaign) {
        status = 'assigned';
      }

      // If updateStatus is true and the phone was previously marked as 'sold',
      // don't change the status
      if (updateStatus && existingPhone && existingPhone.status === 'sold') {
        status = 'sold';
      }

      // Prepare capabilities object
      const capabilities = {
        voice: twilioNumber.capabilities.voice,
        sms: twilioNumber.capabilities.sms,
        mms: twilioNumber.capabilities.mms,
      };

      if (existingPhone) {
        // Update existing phone
        existingPhone.sid = twilioNumber.sid;
        existingPhone.friendlyName = twilioNumber.friendlyName;
        if (updateStatus) {
          existingPhone.status = status;
        }
        existingPhone.region = twilioNumber.addressRequirements;
        existingPhone.capabilities = capabilities;
        existingPhone.lastSyncDate = new Date();

        await existingPhone.save();
        return existingPhone;
      }

      // Create new phone
      const newPhone = await TwilioPhone.create({
        phoneNumber,
        sid: twilioNumber.sid,
        friendlyName: twilioNumber.friendlyName,
        status,
        region: twilioNumber.addressRequirements,
        capabilities,
        purchaseDate: new Date(),
        lastSyncDate: new Date(),
      });

      return newPhone;
    });

    const syncedPhones = await Promise.all(syncPromises);

    logger.info(`Synced ${syncedPhones.length} phone numbers with Twilio`);
    return syncedPhones;
  } catch (error) {
    logger.error(`Error syncing phone data: ${error}`);
    return [];
  }
};

/**
 * Gets all phone numbers with a specific status
 * @param {string} status - The status to filter by
 * @returns {Promise<Array>} - Array of phone numbers with the specified status
 */
const getPhonesByStatus = async (status) => {
  try {
    return await TwilioPhone.findAll({
      where: { status },
    });
  } catch (error) {
    logger.error(`Error getting phones by status: ${error}`);
    return [];
  }
};

/**
 * Updates the status of a phone number
 * @param {string} phoneNumber - The phone number to update
 * @param {string} status - The new status for the phone number
 * @returns {Promise<boolean>} - True if the status was successfully updated
 */
const updatePhoneStatus = async (phoneNumber, status) => {
  try {
    const phone = await TwilioPhone.findOne({
      where: { phoneNumber },
    });

    if (!phone) {
      logger.warn(`Phone number ${phoneNumber} not found in database`);
      return false;
    }

    phone.status = status;
    phone.lastSyncDate = new Date();
    await phone.save();

    logger.info(`Updated status of phone number ${phoneNumber} to ${status}`);
    return true;
  } catch (error) {
    logger.error(`Error updating phone status: ${error}`);
    return false;
  }
};

module.exports = {
  syncPhoneData,
  getPhonesByStatus,
  updatePhoneStatus,
};
