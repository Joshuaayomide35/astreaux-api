const schedule = require('node-schedule');
const { startCampaign, endCampaigns } = require('./campaign-service');
const { HUBSPOT_IMPORT_HOUR } = require('../config/constants');
const {
  importLeadsFromHubspotForUsersWithSubscription,
} = require('./hubspot-service');
const { syncPhoneData } = require('./twilio-phone-service');
const { createTwilioPoolIfNeed } = require('./twilio-phones-pool-service');
const logger = require('../config/logger');

const jobEvery5Minutes = schedule.scheduleJob(
  '*/5   * * * *',
  async function () {
    await startCampaign();
    await endCampaigns();
  }
);

const jobHubspotAutoImport = schedule.scheduleJob(
  `0 ${HUBSPOT_IMPORT_HOUR} * * *`,
  async function () {
    await importLeadsFromHubspotForUsersWithSubscription();
  }
);

const jobDailyPhoneSync = schedule.scheduleJob(
  '0 0 * * *', // Run at midnight (12am) every day
  async function () {
    logger.info('Running scheduled phone data sync');

    // First, ensure we have a pool of phone numbers
    await createTwilioPoolIfNeed();

    // Then sync the phone data without changing 'sold' status
    await syncPhoneData(true);

    logger.info('Scheduled phone data sync completed');
  }
);
const runJobs = () => {
  jobEvery5Minutes.invoke();
  jobHubspotAutoImport.invoke();
  jobDailyPhoneSync.invoke();
};

module.exports = {
  runJobs,
};
