const { CampaignAttachmentData } = require('../models');
const logger = require('../config/logger');

const addOrUpdateCampaignAttachmentDataToCampaign = async (
  campaignId,
  extractedText
) => {
  try {
    const campaignWithAttachment = await CampaignAttachmentData.count({
      where: { campaignId },
    });
    if (!campaignWithAttachment) {
      await CampaignAttachmentData.create({
        campaignId,
        data: extractedText,
      });
      return true;
    }
    await CampaignAttachmentData.update(
      { data: extractedText },
      {
        where: { campaignId },
      }
    );

    return true;
  } catch (err) {
    logger.error(`Error adding text to campaign: ${err}`);
    return false;
  }
};

module.exports = { addOrUpdateCampaignAttachmentDataToCampaign };
