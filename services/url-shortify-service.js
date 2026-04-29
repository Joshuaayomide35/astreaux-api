const crypto = require('crypto');
const { Op } = require('sequelize');
const { API_URL } = require('../config/constants');
const { ShortenedURL, ShortenedURLClick, Campaign } = require('../models');
const { mapShortedUrlToDto } = require('../utill/mapper');
const logger = require('../config/logger');

let NORMALIZE_URL = API_URL;
if (!NORMALIZE_URL.endsWith('/')) {
  NORMALIZE_URL += '/';
}
const generateUrlToken = (url) => {
  return crypto
    .createHash('sha256')
    .update(url + Date.now())
    .digest('base64')
    .replace(/[^a-zA-Z0-9]/g, '')
    .substring(0, 8);
};
const saveShortenedURL = async (url, token, campaignId) => {
  const existingRecord = await ShortenedURL.findOne({
    where: { url, campaignId },
  });
  if (existingRecord) {
    return existingRecord;
  }
  return await ShortenedURL.create({ url, token, campaignId });
};

const shortenURLAndSave = async (originalURL, campaignId) => {
  if (!originalURL) {
    throw new Error('URL cannot be empty');
  }
  const token = generateUrlToken(originalURL);
  const createdShortUrl = await saveShortenedURL(
    originalURL,
    token,
    campaignId
  );
  return mapShortedUrlToDto(createdShortUrl);
};
const incrementShortedUrlClicks = async (token, incrementBy = 1) => {
  if (incrementBy < 1) incrementBy = 1;
  const incremented = await ShortenedURL.increment('clicks', {
    by: incrementBy,
    where: { token },
    returning: true,
  });
  console.log(`${JSON.stringify(incremented, null, 2)}\n`);
  const updatedEntity = incremented[0][0][0];
  if (!updatedEntity) {
    throw new Error('URL not found');
  }
  await ShortenedURLClick.create({ shortenedURLId: updatedEntity.id });
  return mapShortedUrlToDto(updatedEntity);
};

const getShortedUrlStatsByToken = async (token) => {
  const shortedUrl = await ShortenedURL.findOne({ where: { token } });
  return mapShortedUrlToDto(shortedUrl);
};
const getShortedUrlStatsByUrlAndCampaignId = async (url, campaignId) => {
  const shortedUrl = await ShortenedURL.findOne({ where: { url, campaignId } });
  return mapShortedUrlToDto(shortedUrl);
};
const getShortenUrlWithClicksByUserIdAndDateRangeClicks = async (
  userId,
  { start, end }
) => {
  try {
    const userCampaignIds = await Campaign.findAll({
      where: { userId },
      attributes: ['id'],
      raw: true,
    });

    const shortenedUrls = await ShortenedURL.findAll({
      where: {
        campaignId: userCampaignIds.map((c) => c.id),
      },
      include: [
        {
          association: 'clickList',
          required: true,
          createdAt: {
            [Op.gte]: start,
            [Op.lte]: end,
          },
        },
      ],
    });
    return shortenedUrls.map(mapShortedUrlToDto);
  } catch (e) {
    logger.error(`Error fetching shortened URLs: ${e.message}`);
    return [];
  }
};
module.exports = {
  shortenURLAndSave,
  getShortedUrlStatsByToken,
  incrementShortedUrlClicks,
  getShortedUrlStatsByUrlAndCampaignId,
  generateUrlToken,
  getShortenUrlWithClicksByUserIdAndDateRangeClicks,
};
