const hubspot = require('@hubspot/api-client');
const Bottleneck = require('bottleneck');
const { Op } = require('sequelize');
const {
  HUBSPOT_REDIRECT_URI,
  HUBSPOT_CLIENT_ID,
  HUBSPOT_CLIENT_SECRET,
  API_URL,
} = require('../config/constants');
const { AuthToken, User, Subscription } = require('../models');
const { authKeyServices } = require('../utill/const');
const logger = require('../config/logger');
const { saveLeadsToDB } = require('./import-service');

const hubspotClient = new hubspot.Client({
  developerApiKey: process.env.HUBSPOT_API,
});
const bottleneckMaxConcurrent = 5;
const bottleneckMinTime = 200;
// eslint-disable-next-line consistent-return
async function exchangeHubspotCodeForToken(code, old = false) {
  const grantType = 'authorization_code';
  let apiUrl = API_URL;
  if (apiUrl.endsWith('/')) {
    apiUrl = apiUrl.slice(0, -1);
  }
  try {
    const isOldApi = !old;
    const apiResponse = await hubspotClient.oauth.tokensApi.create(
      grantType,
      code,
      isOldApi
        ? `${apiUrl}/integration/hubspot/callback`
        : HUBSPOT_REDIRECT_URI,
      HUBSPOT_CLIENT_ID,
      HUBSPOT_CLIENT_SECRET
    );
    return isOldApi ? apiResponse : apiResponse.accessToken;
  } catch (error) {
    logger.error(`Error exchanging Hubspot code for token: ${error}`);
    throw error;
  }
}

async function getContacts(accessToken) {
  const userHubspotClient = new hubspot.Client({ accessToken });
  return userHubspotClient.crm.contacts.getAll(undefined, undefined, [
    'city',
    'email',
    'firstname',
    'lastname',
    'company',
    'phone',
    'jobtitle',
    'state',
    'mobilephone',
    'work_email',
    'hs_whatsapp_phone_number',
  ]);
}
const getHubspotAuthLinkWithUserId = (userId) => {
  const baseUrl = 'https://app-eu1.hubspot.com/oauth/authorize';
  let apiUrl = API_URL;
  if (apiUrl.endsWith('/')) {
    apiUrl = apiUrl.slice(0, -1);
  }
  const params = new URLSearchParams({
    client_id: HUBSPOT_CLIENT_ID,
    redirect_uri: `${apiUrl}/integration/hubspot/callback`,
    scope: [
      'crm.lists.read',
      'crm.schemas.contacts.read',
      'crm.objects.contacts.read',
    ].join(' '),
    state: userId,
  });
  return `${baseUrl}?${params.toString()}`;
};
const refreshHubspotAccessToken = async (refreshToken) => {
  const grantType = 'refresh_token';
  try {
    const apiResponse = await hubspotClient.oauth.tokensApi.create(
      grantType,
      undefined,
      undefined,
      HUBSPOT_CLIENT_ID,
      HUBSPOT_CLIENT_SECRET,
      refreshToken
    );
    return {
      accessToken: apiResponse.accessToken,
      refreshToken: apiResponse.refreshToken,
      expiresIn: apiResponse.expiresIn,
    };
  } catch (error) {
    logger.error(`Error refreshing Hubspot token: ${error}`);
    throw error;
  }
};
const saveHubspotTokens = async (tokens, userId) => {
  try {
    const { accessToken, refreshToken, expiresIn } = tokens;
    const expiredTime = new Date();
    expiredTime.setSeconds(expiredTime.getSeconds() + expiresIn);
    const existingToken = await AuthToken.findOne({
      where: { userId, service: authKeyServices.HUBSPOT },
    });
    if (existingToken) {
      return await existingToken.update({
        accessToken,
        refreshToken,
        expiredTime,
      });
    }
    return await AuthToken.create({
      accessToken,
      refreshToken,
      expiredTime,
      userId,
      service: authKeyServices.HUBSPOT,
    });
  } catch (error) {
    logger.error(
      `Error while saving or updating Calendly tokens: ${error.message}`
    );
    throw error;
  }
};
const logoutHubspotByUserId = async (userId) => {
  try {
    await AuthToken.destroy({
      where: { userId, service: authKeyServices.HUBSPOT },
    });
    return true;
  } catch (error) {
    logger.error(
      `Error while logging out Hubspot by user ID: ${error.message}`
    );
    return false;
  }
};
const getHubspotAccessKeyByUserId = async (userId) => {
  try {
    const token = await AuthToken.findOne({
      where: { userId, service: authKeyServices.HUBSPOT },
    });
    if (!token) {
      logger.error(`No Hubspot token found for user with ID ${userId}`);
      return null;
    }
    const currentTime = new Date().getTime();
    if (currentTime < token.expiredTime) {
      return token.accessToken;
    }
    const refreshedTokens = await refreshHubspotAccessToken(token.refreshToken);
    const {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      expiresIn: newExpiredIn,
    } = refreshedTokens;
    const newExpiredTime = new Date().getTime() + newExpiredIn * 1000;
    await token.update({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      expiredTime: newExpiredTime,
    });
    return newAccessToken;
  } catch (error) {
    logger.error(
      `Error while retrieving or updating Hubspot token for user ${userId}: ${error.message}`
    );
    throw error;
  }
};
const importLeadsFromHubSpot = async (token, userId) => {
  const contacts = await getContacts(token);
  await saveLeadsToDB(contacts, userId, 'HubSpot');
};
const processHubspotUser = async (user, returnSuccess = false) => {
  try {
    logger.debug(`HubSpot lead import start for user ${user.id}`);
    const hubspotToken = await getHubspotAccessKeyByUserId(user.id);
    if (!hubspotToken) {
      logger.warn(`HubSpot Access Key not found for user ${user.id}`);
      if (returnSuccess) {
        return false;
      }
      return;
    }

    await importLeadsFromHubSpot(hubspotToken, user.id);
    if (returnSuccess) {
      return true;
    }
    logger.debug(`HubSpot lead import completed for user ${user.id}`);
  } catch (error) {
    logger.error(`Error processing user ${user.id}: ${error}`);
  }
};

const getUsersWithActiveSubscription = async () => {
  return await User.findAll({
    include: [
      {
        model: Subscription,
        as: 'subscription',
        required: true,
        where: {
          userId: {
            [Op.ne]: null,
          },
        },
      },
    ],
  });
};
const importLeadsFromHubspotForUsersWithSubscription = async () => {
  try {
    const users = await getUsersWithActiveSubscription();
    logger.info(
      `Found users with active subscriptions for hubspot sync: ${users.length}`
    );

    if (users.length === 0) return;

    const limiter = new Bottleneck({
      maxConcurrent: bottleneckMaxConcurrent,
      minTime: bottleneckMinTime,
    });
    const tasks = users.map((user) =>
      limiter.schedule(() => processHubspotUser(user))
    );

    await Promise.all(tasks);
    logger.info(`Hubspot synchronization completed for ${users.length} users.`);
  } catch (error) {
    logger.error(`Error during synchronization process: ${error}`);
  }
};

module.exports = {
  exchangeHubspotCodeForToken,
  getHubspotAuthLinkWithUserId,
  saveHubspotTokens,
  getHubspotAccessKeyByUserId,
  importLeadsFromHubspotForUsersWithSubscription,
  importLeadsFromHubSpot,
  processHubspotUser,
  getContacts,
  logoutHubspotByUserId,
};
