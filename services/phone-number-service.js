const { buyNumber } = require('./delivery/sms/twilio-sms-API');
const { getCampaignById } = require('./campaign-service');

const validateData = (data) => {
  const { number, campaignId } = data;
  return number && campaignId;
};

const checkCampaignToPlatformAndStatus = async (
  campaignId,
  platform,
  status
) => {
  const campaign = await getCampaignById(campaignId);
  if (
    campaign &&
    campaign.status === status &&
    campaign.platforms.includes(platform)
  ) {
    return campaign;
  }
  return null;
};

const purchaseNumber = async (number) => {
  const numberResponse = await buyNumber(number);
  if (numberResponse) {
    return numberResponse.phoneNumber;
  }
  return null;
};

module.exports = {
  validateData,
  checkCampaignToPlatformAndStatus,
  purchaseNumber,
};
