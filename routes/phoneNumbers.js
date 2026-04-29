const router = require('express').Router();
const { addNumberToCampaign } = require('../services/campaign-service');
const {
  getAvailableNumbers,
} = require('../services/delivery/sms/twilio-sms-API');
const logger = require('../config/logger');
const { platformList } = require('../utill/const');
const {
  validateData,
  purchaseNumber,
  checkCampaignToPlatformAndStatus,
} = require('../services/phone-number-service');
const {
  getTwilioFreeNumbers,
  connectNumberToCampaign,
} = require('../services/twilio-phones-pool-service');

router.get('/', async (req, res) => {
  const numbers = await getTwilioFreeNumbers();
  res.json(numbers);
});

router.post('/', async (req, res) => {
  const { number, campaignId } = req.body;

  if (!validateData(req.body)) {
    res.status(401).json('Invalid data!');
    return;
  }

  const campaign = await checkCampaignToPlatformAndStatus(
    campaignId,
    platformList.SMS,
    'NEW'
  );
  if (!campaign) {
    res
      .status(400)
      .json("Campaign not found or campaign doesn't have SMS platform");
    return;
  }

  const isAddedNumberToCampaign = await connectNumberToCampaign(
    number,
    campaignId
  );
  if (!isAddedNumberToCampaign) {
    res
      .status(500)
      .json(
        `Number not added to campaign! Contact support with data: campaignId: ${campaignId}, phoneNumberId: ${number}`
      );
    return;
  }

  res.json('Success!');
});
module.exports = router;
