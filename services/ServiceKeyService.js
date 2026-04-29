const { ServiceKey, Campaign } = require('../models');
const logger = require('../config/logger');

const getFacebookPageAccessTokenByPageId = async (pageId) => {
  try {
    const key = ServiceKey.findOne({
      where: { serviceId: pageId, service: 'facebook', type: 'fb_page' },
      include: [{ model: Campaign, as: 'campaign', include: ['facebookAd'] }],
    });
    return key || null;
  } catch (e) {
    logger.error("Couldn't find the pageId access token");
    return null;
  }
};
const getInstagramAccessTokenByPageId = async (instId) => {
  try {
    const key = ServiceKey.findOne({
      where: {
        serviceId: instId,
        service: 'instagram',
        type: 'inst_business_account',
      },
      include: [{ model: Campaign, as: 'campaign', include: ['facebookAd'] }],
    });
    return key || null;
  } catch (e) {
    logger.error("Couldn't find the pageId access token");
    return null;
  }
};

module.exports = {
  getFacebookPageAccessTokenByPageId,
  getInstagramAccessTokenByPageId,
};
