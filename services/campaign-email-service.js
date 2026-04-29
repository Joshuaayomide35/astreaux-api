const logger = require('../config/logger');
const { CampaignsEmail } = require('../models');

const getCampaignEmailsByCampaign = async (campaignId) => {
  try {
    return await CampaignsEmail.findAll({ where: { campaignId } });
  } catch (err) {
    logger.error(err);
    return [];
  }
};
const addCampaignEmailToCampaign = async (
  type,
  email,
  password,
  campaignId,
  isPrimary
) => {
  try {
    if (isPrimary) {
      await CampaignsEmail.update({ isPrimary: false }, { campaignId });
    } else {
      isPrimary = false;
      const emailIsExists = await CampaignsEmail.findOne({
        where: { campaignId },
      });
      if (!emailIsExists) {
        isPrimary = true;
      }
    }
    return await CampaignsEmail.create({
      type,
      email,
      password,
      campaignId,
      isPrimary,
    });
  } catch (err) {
    logger.error(err);
    return null;
  }
};

const setPrimaryCampaignEmailByCampaignIdAndEmailId = async (
  campaignId,
  emailId
) => {
  try {
    await CampaignsEmail.update({ isPrimary: false }, { campaignId });
    await CampaignsEmail.update(
      { isPrimary: true },
      { where: { id: emailId } }
    );
    return true;
  } catch (err) {
    logger.error(err);
    return false;
  }
};

const deleteCampaignEmailById = async (id) => {
  try {
    return !!(await CampaignsEmail.destroy({ where: { id } }));
  } catch (err) {
    logger.error(err);
    return false;
  }
};
module.exports = {
  getCampaignEmailsByCampaign,
  addCampaignEmailToCampaign,
  deleteCampaignEmailById,
  setPrimaryCampaignEmailByCampaignIdAndEmailId,
};
