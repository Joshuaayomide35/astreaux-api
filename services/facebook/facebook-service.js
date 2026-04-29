const axios = require('axios');
const moment = require('moment');
const { Op } = require('sequelize');
const logger = require('../../config/logger');
const { ServiceKey, FacebookAd, User, Campaign } = require('../../models');
const {
  FACEBOOK_CLIENT_ID,
  FACEBOOK_VERIFY_TOKEN,
  FACEBOOK_CLIENT_SECRET,
  API_URL,
} = require('../../config/constants');
const {
  getFacebookPageAccessTokenByPageId,
  getInstagramAccessTokenByPageId,
} = require('../ServiceKeyService');
const {
  processNewMessage,
  setIsSeenInstagramByServiceId,
  setIsSeenFacebookByEvent,
} = require('../messages-service');
const { AdInsightsFields, platformList } = require('../../utill/const');
const { FilterParam } = require('../../utill/filter');
const {
  findCustomerAndActiveCampaignByMetaPageId,
} = require('../user-service');
const {
  mapLeadFields,
  mapFacebookFormLeadDataToLead,
  normalizeFacebookFormLead,
} = require('../../utill/mapper');

const graphVersion = process.env.GRAPH_VERSION || 'v22.0';
let facebookAppAccessToken = null;

const getFacebookAdAccounts = async (accessToken) => {
  try {
    const response = await axios.get(
      `https://graph.facebook.com/${graphVersion}/me/adaccounts`,
      {
        params: {
          access_token: accessToken,
          fields: 'id,name',
        },
      }
    );
    return response.data.data;
  } catch (error) {
    logger.error('Error getting Facebook ad accounts:', error);
    return [];
  }
};
const getInstagramBusinessAccounts = async (accessToken, withToken = false) => {
  try {
    const response = await axios.get(
      `https://graph.facebook.com/${graphVersion}/me/accounts`,
      {
        params: {
          access_token: accessToken,
          fields: `instagram_business_account{id,name}${
            withToken ? ',access_token' : ''
          }`,
        },
      }
    );

    const { data } = response.data;
    return data
      .filter((page) => page.instagram_business_account)
      .map((page) => ({
        id: page.instagram_business_account.id,
        name: page.instagram_business_account.name,
        accessToken: page.access_token,
      }));
  } catch (error) {
    logger.error('Error getting Instagram business accounts:', error);
    return [];
  }
};
const getInstagramBusinessAccount = async (
  facebookAccessToken,
  instagramId,
  withToken = false
) => {
  try {
    const response = await axios.get(
      `https://graph.facebook.com/${graphVersion}/${instagramId}`,
      {
        params: {
          access_token: facebookAccessToken,
          fields: `id,name`,
        },
      }
    );

    const { data } = response;
    const { id, name, access_token: accessToken } = data;

    return {
      id,
      name,
      accessToken: withToken ? accessToken : undefined,
    };
  } catch (error) {
    logger.error(
      `Error getting Instagram business account for ID ${instagramId}:`,
      error
    );
    return null;
  }
};
const getFacebookUserData = async (accessToken) => {
  try {
    const response = await axios.get(
      `https://graph.facebook.com/${graphVersion}/me`,
      {
        params: {
          access_token: accessToken,
          fields: 'id,name,email',
        },
      }
    );
    return response.data;
  } catch (error) {
    logger.error('Error getting Facebook user data:', error);
    throw error;
  }
};
const getFacebookPages = async (accessToken) => {
  try {
    const response = await axios.get(
      `https://graph.facebook.com/${graphVersion}/me/accounts`,
      {
        params: {
          access_token: accessToken,
          fields: 'id,name,access_token',
        },
      }
    );
    return response.data.data;
  } catch (error) {
    logger.error('Error getting Facebook accounts:', error);
    return [];
  }
};
const getAppAccessToken = async (
  appId = FACEBOOK_CLIENT_ID,
  appSecret = FACEBOOK_CLIENT_SECRET
) => {
  if (!facebookAppAccessToken) {
    const url = `https://graph.facebook.com/oauth/access_token`;
    try {
      const response = await axios.get(url, {
        params: {
          client_id: appId,
          client_secret: appSecret,
          grant_type: 'client_credentials',
        },
      });
      facebookAppAccessToken = response.data.access_token;
      logger.info('Successfully fetched App Access Token');
    } catch (error) {
      logger.error('Error getting App Access Token:', error);
      throw error;
    }
  }
  return facebookAppAccessToken;
};
const getFacebookCampaigns = async (adAccountId, accessToken) => {
  try {
    const response = await axios.get(
      `https://graph.facebook.com/${graphVersion}/${adAccountId}/campaigns`,
      {
        params: {
          access_token: accessToken,
          fields: 'id,name,status',
        },
      }
    );
    return response.data.data;
  } catch (error) {
    logger.error('Error getting Facebook campaigns:', error);
    return [];
  }
};

const getFacebookAdsByCampaign = async (campaignId, accessToken) => {
  try {
    const response = await axios.get(
      `https://graph.facebook.com/${graphVersion}/${campaignId}/ads`,
      {
        params: {
          access_token: accessToken,
          fields: 'id,name,creative{id,object_story_spec}',
        },
      }
    );
    return response.data.data;
  } catch (error) {
    logger.error('Error getting Facebook ads by campaign:', error);
    return [];
  }
};
const getAdWithCreative = async (adId, accessToken) => {
  try {
    const response = await axios.get(
      `https://graph.facebook.com/${graphVersion}/${adId}`,
      {
        params: {
          access_token: accessToken,
          fields: 'id, name, creative{id,object_story_spec}',
        },
      }
    );
    if (response.data && response.data.creative) {
      return response.data;
    }
    logger.warn(`No creative found for ad ${adId}`);
    return null;
  } catch (error) {
    logger.error('Error getting Facebook creative by ad:', error);
    return null;
  }
};
const getPageInfoByPageId = async (pageId, userAccessToken) => {
  try {
    const response = await axios.get(
      `https://graph.facebook.com/${graphVersion}/${pageId}`,
      {
        params: {
          access_token: userAccessToken,
          fields: 'id,name,access_token',
        },
      }
    );
    if (response.data && response.data.id) {
      return {
        id: response.data.id,
        name: response.data.name,
        accessToken: response.data.access_token,
      };
    }
    logger.warn(`No page info found for page ID ${pageId}`);
    return null;
  } catch (error) {
    logger.error(`Error getting Facebook page info: ${error.message}`);
    return null;
  }
};
const getFacebookAdCreative = async (adId, accessToken) => {
  try {
    const response = await axios.get(
      `https://graph.facebook.com/${graphVersion}/${adId}?fields=object_story_id`,
      {
        params: {
          access_token: accessToken,
        },
      }
    );
    return response.data;
  } catch (error) {
    logger.error('Error getting Facebook ad creative:', error);
    return null;
  }
};

const getCampaignPosts = async (campaignId, accessToken) => {
  try {
    const ads = await getFacebookAdsByCampaign(campaignId, accessToken);

    const postsPromises = ads.map(async (ad) => {
      if (ad?.creative?.instagram_actor_id) {
        const response = await axios.get(
          `https://graph.facebook.com/${graphVersion}/${ad.creative.instagram_actor_id}`,
          {
            params: {
              access_token: accessToken,
              fields: 'id,media_type,media_url,permalink,caption,timestamp',
            },
          }
        );
        return { ...response.data, platform: 'instagram' };
      }
      if (ad.object_story_id) {
        const response = await axios.get(
          `https://graph.facebook.com/${graphVersion}/${ad.object_story_id}`,
          {
            params: {
              access_token: accessToken,
              fields: 'id,message,created_time',
            },
          }
        );
        return { ...response.data, platform: 'facebook' };
      }

      return null;
    });

    const posts = await Promise.all(postsPromises);

    return posts.filter((post) => post !== null);
  } catch (error) {
    logger.error('Error getting campaign posts:', error);
    return [];
  }
};

const subscribePageToWebhook = async (pageId, pageAccessToken) => {
  try {
    const response = await axios.post(
      `https://graph.facebook.com/${graphVersion}/${pageId}/subscribed_apps`,
      {
        object: 'page',
        callback_url: `${API_URL}/webhooks/facebook`,
        subscribed_fields: 'leadgen,feed,messages,message_reads',
        verify_token: FACEBOOK_VERIFY_TOKEN,
      },
      {
        params: {
          access_token: pageAccessToken,
        },
      }
    );
    return response?.data?.success || false;
  } catch (error) {
    logger.error(
      'Failed to subscribe page:',
      error.response ? error.response.data : error.message
    );
    return false;
  }
};
const subscribeUserToWebhook = async (facebookUserId, accessToken) => {
  try {
    const response = await axios.post(
      `https://graph.facebook.com/${graphVersion}/${FACEBOOK_CLIENT_ID}/subscriptions`,
      {
        object: 'page',
        callback_url: `${API_URL}/webhooks/facebook`,
        fields: 'leadgen,feed,messages,message_reads',
        verify_token: FACEBOOK_VERIFY_TOKEN,
      },
      {
        params: {
          access_token: accessToken,
        },
      }
    );
    return response?.data?.success || false;
  } catch (error) {
    logger.error(
      'Failed to subscribe user:',
      error.response ? error.response.data : error.message
    );
    return false;
  }
};
// eslint-disable-next-line consistent-return
const saveFacebookAccessToken = async (
  { campaignId, userId },
  token,
  expired
) => {
  try {
    expired = expired || 5184000;
    const expiredAt = new Date().getTime() + expired * 1000;
    const { id, name } = await getFacebookUserData(token);
    const appAccessToken = await getAppAccessToken();
    const isSubscribed = await subscribeUserToWebhook(id, appAccessToken);
    const serviceKeyData = {
      key: token,
      expiredAt,
      name,
      serviceId: id,
      type: 'ad_account',
      service: 'facebook',
      isNeedWebhook: true,
      isWebhookSubscribe: isSubscribed,
    };
    const where = {
      type: 'ad_account',
      service: 'facebook',
    };
    if (campaignId) {
      where.campaignId = campaignId;
      serviceKeyData.campaignId = campaignId;
    }
    if (userId) {
      where.userId = userId;
      serviceKeyData.userId = userId;
    }
    const [existingKey, created] = await ServiceKey.findOrCreate({
      where,
      defaults: serviceKeyData,
    });
    console.log({ existingKey, created, serviceKeyData });
    if (!created) {
      await existingKey.update(serviceKeyData);
    }
    return true;
  } catch (error) {
    logger.error('Error saving Facebook access token:', error);
    return false;
  }
};
const saveInstagramAccessToken = async (campaignId, token, userId) => {
  try {
    const longTokenResponse = await axios.get(
      `https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=${FACEBOOK_CLIENT_SECRET}&access_token=${token}`
    );
    const { access_token: longLivedToken, expires_in: expiresIn } =
      longTokenResponse.data;
    const expiredAt = new Date().getTime() + expiresIn * 1000;
    const serviceKeyCreationData = {
      key: longLivedToken,
      campaignId,
      expiredAt,
      userId,
      service: 'instagram',
      type: 'business_account',
      isNeedWebhook: true,
      isWebhookSubscribe: true,
    };

    await ServiceKey.create(serviceKeyCreationData);
  } catch (error) {
    logger.error('Error saving Instagram access token:', error);
  }
};
const getFacebookAdAccountsByCampaignId = async (campaignId) => {
  try {
    const serviceKey = await ServiceKey.findOne({
      where: {
        campaignId,
        type: 'ad_account',
        service: 'facebook',
      },
    });
    return await getFacebookAdAccounts(serviceKey.key);
  } catch (error) {
    logger.error('Error getting Facebook ad accounts by campaign ID:', error);
    return [];
  }
};
const getFacebookAdAccountsByUserId = async (userId) => {
  try {
    const serviceKey = await ServiceKey.findOne({
      where: {
        userId,
        type: 'ad_account',
        service: 'facebook',
        campaignId: null,
      },
    });
    return await getFacebookAdAccounts(serviceKey.key);
  } catch (error) {
    logger.error('Error getting Facebook ad accounts by user ID:', error);
    return [];
  }
};
const getInstagramBusinessAccountsByCampaignId = async (campaignId) => {
  try {
    const serviceKey = await ServiceKey.findOne({
      where: {
        campaignId,
        type: 'ad_account',
        service: 'facebook',
      },
    });
    return await getInstagramBusinessAccounts(serviceKey.key);
  } catch (error) {
    logger.error('Error getting Facebook ad accounts by campaign ID:', error);
    return [];
  }
};
const getInstagramBusinessAccountsByUserId = async (userId) => {
  try {
    const serviceKey = await ServiceKey.findOne({
      where: {
        userId,
        type: 'ad_account',
        campaignId: null,
        service: 'facebook',
      },
    });
    return await getInstagramBusinessAccounts(serviceKey.key);
  } catch (error) {
    logger.error('Error getting Instagram ad accounts by campaign ID:', error);
    return [];
  }
};
const getFacebookAdCampaignsByAdAccountIdAndCampaignId = async (
  adAccountId,
  campaignId,
  isUser = false
) => {
  try {
    const where = {
      type: 'ad_account',
      service: 'facebook',
      campaignId: null,
    };
    where.userId = campaignId;
    const serviceKey = await ServiceKey.findOne({
      where,
    });
    return (await getFacebookCampaigns(adAccountId, serviceKey.key)).filter(
      (campaign) => campaign.status === 'ACTIVE'
    );
  } catch (error) {
    logger.error(
      'Error getting Facebook ad campaigns by ad account ID and campaign ID:',
      error
    );
    return [];
  }
};
const saveFacebookAdToCampaign = async (
  campaignId,
  adAccountId,
  adId,
  userId
) => {
  const serviceKeyUser = await ServiceKey.findOne({
    where: {
      userId,
      type: 'ad_account',
      service: 'facebook',
      campaignId: null,
    },
  });
  const campaignServiceKeyCreationData = {
    userId,
    campaignId,
    service: serviceKeyUser.service,
    type: serviceKeyUser.type,
    key: serviceKeyUser.key,
    expiredAt: serviceKeyUser.expiredAt,
    serviceId: serviceKeyUser.serviceId,
    isNeedWebhook: serviceKeyUser.isNeedWebhook,
    name: serviceKeyUser.name,
  };
  const serviceKeyCreated = await ServiceKey.create(
    campaignServiceKeyCreationData
  );
  const serviceKey = await ServiceKey.findOne({
    where: {
      id: serviceKeyCreated.id,
    },
    include: ['campaign'],
  });
  const userAccessToken = serviceKey.key;
  const { creative, name } = await getAdWithCreative(adId, userAccessToken);
  if (!creative || !creative.object_story_spec) {
    return { status: 400, message: "Ad don't have connected page." };
  }
  const objectStorySpec = creative.object_story_spec;
  const pageId = objectStorySpec?.page_id;
  const creativeId = creative.id;
  const pageData = await getPageInfoByPageId(pageId, userAccessToken);
  const campaignPlatforms = serviceKey.campaign.platforms;
  const platform = campaignPlatforms[0];
  const isPageInActiveCampaignWithData =
    await findCustomerAndActiveCampaignByMetaPageId(pageId, platform);
  if (
    isPageInActiveCampaignWithData &&
    isPageInActiveCampaignWithData.campaign
  ) {
    const errorMessage = `Facebook page ${pageId} is already in an active campaign - ${isPageInActiveCampaignWithData.campaign.name} (${isPageInActiveCampaignWithData.campaign.id})!`;
    logger.error(errorMessage);
    return { status: 400, message: errorMessage };
  }

  const isSubscribed = await subscribePageToWebhook(
    pageId,
    pageData.accessToken
  );
  const expiredAt = new Date().getTime() + 5184000 * 1000;
  const pageCredentialsCredentialsData = {
    type: 'fb_page',
    service: 'facebook',
    key: pageData.accessToken,
    expiredAt,
    serviceId: pageId,
    campaignId,
    name: pageData.name,
    isNeedWebhook: true,
    isWebhookSubscribe: isSubscribed,
  };
  const createdPageCredentials = await ServiceKey.create(
    pageCredentialsCredentialsData
  );

  const {
    message: adMessage,
    name: adName,
    link: adLink,
  } = objectStorySpec?.link_data || {};
  const { lead_gen_form_id: leadGenFormId } =
    objectStorySpec?.link_data?.call_to_action?.value || {};
  const allowedPlatforms = [];
  if (objectStorySpec?.page_id) allowedPlatforms.push(platformList.FACEBOOK);
  if (objectStorySpec?.instagram_actor_id)
    allowedPlatforms.push(platformList.INSTAGRAM);

  await FacebookAd.create({
    facebookAdId: adId,
    facebookAdName: name,
    facebookCreativeId: creativeId,
    campaignId,
    accountCredentialsId: serviceKey.id,
    pageCredentialsId: createdPageCredentials.id,
    adMessage,
    adName,
    adLink,
    leadGenFormId,
    allowedPlatforms,
  });
  return {
    status: 200,
    message: 'Facebook ad saved to campaign successfully.',
  };
};
const saveInstagramToCampaign = async (campaignId, accountId, userId) => {
  const serviceKey = await ServiceKey.findOne({
    where: {
      type: 'fb_page',
      service: 'facebook',
      campaignId,
    },
  });
  const isExistInstagramAccountInActiveCampaign =
    await findCustomerAndActiveCampaignByMetaPageId(
      accountId,
      platformList.INSTAGRAM
    );
  if (
    isExistInstagramAccountInActiveCampaign &&
    isExistInstagramAccountInActiveCampaign.campaign
  ) {
    throw new Error(
      `Instagram account ${accountId} is already in an active campaign - ${isExistInstagramAccountInActiveCampaign.campaign.id}!`
    );
  }
  const { key, expiredAt } = serviceKey;
  const { name } = await getInstagramBusinessAccount(key, accountId);

  const instagramCredentialsData = {
    type: 'inst_business_account',
    service: 'instagram',
    key,
    expiredAt,
    serviceId: accountId,
    campaignId,
    name,
    isNeedWebhook: false,
    isWebhookSubscribe: false,
  };
  const createdPageCredentials = await ServiceKey.create(
    instagramCredentialsData
  );
  return !!createdPageCredentials;
};

const getFacebookAdsByCampaignAndAdCampaign = async (
  adCampaignId,
  campaignId
) => {
  try {
    const where = { type: 'ad_account', service: 'facebook', campaignId: null };
    where.userId = campaignId;
    const serviceKey = await ServiceKey.findOne({
      where,
    });
    const ads = await getFacebookAdsByCampaign(adCampaignId, serviceKey.key);
    return ads || [];
  } catch (error) {
    logger.error(
      'Error fetching Facebook ads by campaign and ad campaign:',
      error
    );
    return [];
  }
};
const getAccessToken = (pageId, type = 'fb_page') => {
  switch (type) {
    case 'fb_page':
      return getFacebookPageAccessTokenByPageId(pageId);
    case 'inst_business_account':
      return getInstagramAccessTokenByPageId(pageId);
    default:
      throw new Error(`Unsupported type: ${type}`);
  }
};
const PLATFORM = {
  FACEBOOK: 'facebook',
  INSTAGRAM: 'instagram',
};

const sendMetaMessage = async (recipientId, message, pageToken) => {
  const url = `https://graph.facebook.com/${graphVersion}/me/messages?access_token=${pageToken}`;
  const body = {
    recipient: { id: recipientId },
    message: { text: message },
  };

  try {
    const response = await axios.post(url, body, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pageToken}`,
      },
    });

    const result = response.data;
    if (result.error) {
      throw new Error(`Failed to send message: ${result.error.message}`);
    }

    return result;
  } catch (error) {
    throw new Error(
      error?.response?.data?.error?.message || 'Error sending meta message!'
    );
  }
};

const getUserInfo = async (userId, pageToken, platform) => {
  try {
    const fields =
      platform === PLATFORM.INSTAGRAM
        ? 'username,name'
        : 'first_name,last_name';
    const url = `https://graph.facebook.com/${graphVersion}/${userId}?fields=${fields}&access_token=${pageToken}`;

    const response = await axios.get(url);

    if (response.data.error) {
      throw new Error(
        `Failed to get user info: ${JSON.stringify(
          response.data.error,
          null,
          2
        )}`
      );
    }

    return {
      platform,
      id: userId,
      ...response.data,
      fetchedAt: new Date(),
    };
  } catch (error) {
    logger.error('Error getting user info:', error);
    return null;
  }
};

const processMessagingEvent = async (
  messagingEvent,
  pageId,
  pageToken,
  platform,
  io
) => {
  const senderId = messagingEvent.sender.id;

  try {
    const isInstagramDeliveredMessage =
      messagingEvent.message &&
      messagingEvent.message.is_echo &&
      PLATFORM.INSTAGRAM === 'instagram';
    const isInstagramReadMessage =
      messagingEvent.read && platform === PLATFORM.INSTAGRAM;
    const isFacebookReadMessage =
      messagingEvent.read && platform === PLATFORM.FACEBOOK;
    if (isInstagramReadMessage) {
      await setIsSeenInstagramByServiceId(messagingEvent.read.mid);
    } else if (isFacebookReadMessage) {
      await setIsSeenFacebookByEvent(messagingEvent);
    } else if (isInstagramDeliveredMessage) {
      logger.debug(`Message was delivered! ${platform}`);
    } else if (messagingEvent.message) {
      const { mid, text } = messagingEvent.message;
      await processNewMessage(
        platform.toUpperCase(),
        {
          senderId,
          pageToken,
          platform,
          pageId,
          text,
          mid,
        },
        io
      );
    }
  } catch (error) {
    logger.error(`Error processing message from ${senderId}:`, error);
  }
};
const fetchLeadDetails = async (leadgenId, pageToken) => {
  try {
    const response = await axios.get(
      `https://graph.facebook.com/${graphVersion}/${leadgenId}`,
      {
        params: { access_token: pageToken.key },
      }
    );
    return response.data;
  } catch (error) {
    logger.error(
      `Error fetching lead details for ${leadgenId}: ${error.message}`
    );
    return null;
  }
};
const isValidObjectForPlatform = (body, platform) => {
  return (
    (platform === PLATFORM.FACEBOOK && body.object === 'page') ||
    (platform === PLATFORM.INSTAGRAM && body.object === 'instagram')
  );
};
const processLeadgenChanges = async (changes, pageToken, platform) => {
  console.log({ leads: JSON.stringify(changes, null, 2), pageToken, platform });

  try {
    const leadgenChanges = changes.filter(
      (change) => change.field === 'leadgen'
    );

    await Promise.all(
      leadgenChanges.map(async (change) => {
        // eslint-disable-next-line camelcase
        const { leadgen_id } = change.value;

        try {
          // eslint-disable-next-line camelcase

          const leadDetails = await fetchLeadDetails(leadgen_id, pageToken);
          console.log({ leadDetails: JSON.stringify(leadDetails, null, 2) });

          if (leadDetails) {
            const mappedLead = mapLeadFields(leadDetails);
            console.log(JSON.stringify({ mappedLead }, null, 2));

            const normalizedLead = normalizeFacebookFormLead(mappedLead);
            console.log(JSON.stringify({ normalizedLead }, null, 2));

            const { userId } = pageToken.campaign;
            const { leadGenFormId } = pageToken.campaign.facebookAd;
            const leadData = mapFacebookFormLeadDataToLead(
              normalizedLead,
              userId,
              platform
            );
            console.log(JSON.stringify({ leadData }, null, 2));

            const savedLeads =
              // eslint-disable-next-line global-require
              await require('../facebook-form-lead-service').saveFacebookFormLeadsAndAssignToActiveCampaigns(
                [leadData],
                leadGenFormId,
                platform
              );
            logger.info(
              `Created Facebook Form Lead for user ${userId} - (${savedLeads.length} records created)`
            );
          }
        } catch (error) {
          logger.error(
            `Error processing leadgen change for leadgen_id ${leadgen_id}:`,
            error
          );
          console.log(error);
        }
      })
    );
  } catch (error) {
    logger.error('Error processing leadgen changes:', error);
    console.log(error);
  }
};
const processEntry = async (entry, platform, io) => {
  const pageId = entry.id;
  const pageToken = await getAccessToken(
    pageId,
    platform === 'facebook' ? 'fb_page' : 'inst_business_account'
  );
  if (!pageToken) {
    logger.error(`No access token found for page ${pageId}`);
    return;
  }
  if (
    entry.changes &&
    entry.changes.some((change) => change.field === 'leadgen')
  ) {
    await processLeadgenChanges(entry.changes, pageToken, platform);
  }
  const messages = entry.messaging || entry.standby || [];
  const processMessagesPromises = messages.map((messagingEvent) =>
    processMessagingEvent(messagingEvent, pageId, pageToken, platform, io)
  );

  await Promise.all(processMessagesPromises);
};

const handleMetaWebhook = async (req, res) => {
  try {
    const platform = req.path.includes('instagram')
      ? PLATFORM.INSTAGRAM
      : PLATFORM.FACEBOOK;
    const { body } = req;

    if (isValidObjectForPlatform(body, platform)) {
      const processEntriesPromises = body.entry.map((entry) =>
        processEntry(entry, platform, req.io)
      );
      await Promise.all(processEntriesPromises);

      res.status(200).send('EVENT_RECEIVED');
    } else {
      logger.error(
        `Invalid object type: ${body.object} for platform: ${platform}`
      );
      res.sendStatus(404);
    }
  } catch (error) {
    logger.error('Error processing webhook:', error);
    res.sendStatus(500);
  }
};

const getInsights = async (
  id,
  accessToken,
  startDate,
  endDate,
  insightFields = AdInsightsFields
) => {
  startDate = moment(startDate).format('YYYY-MM-DD');
  endDate = moment(endDate).format('YYYY-MM-DD');
  const filter = FilterParam(new Date(startDate), new Date(endDate), 'date');
  const url = `https://graph.facebook.com/${graphVersion}/${id}/insights`;

  const params = {
    access_token: accessToken,
    fields: insightFields.join(','),
    ...filter,
  };

  try {
    const response = await axios.get(url, { params });
    const { data } = response;
    return data.data[0];
  } catch (error) {
    logger.error(
      'Error fetching insights (returned null):',
      error.response.data.error
    );
    return null;
  }
};
const getUserMetaAdStats = async (userId, startDate, endDate) => {
  const ads = await FacebookAd.findAll({
    where: {
      '$campaign.userId$': {
        [Op.eq]: userId,
      },
    },
    include: { all: true },
  });
  const adIdsSet = Array.from(new Set(ads.map((ad) => ad.facebookAdId)));
  let statsArr = [];
  await Promise.all(
    adIdsSet.map(async (id) => {
      const fbAd = ads.find((ad) => ad.facebookAdId === id);
      const insight = await getInsights(
        id,
        fbAd.accountCredentials.key,
        startDate,
        endDate
      );
      if (insight) statsArr.push(insight);
    })
  );
  statsArr = statsArr.filter((stat) => !!stat);
  const aggregatedData = statsArr?.reduce(
    (acc, data) => {
      acc.frequency += data.frequency ? parseFloat(data.frequency) : 0;
      acc.impressions += data.impressions ? parseInt(data.impressions, 10) : 0;
      acc.full_view_impressions += data.full_view_impressions
        ? parseInt(data.full_view_impressions, 10)
        : 0;
      acc.full_view_reach += data.full_view_reach
        ? parseInt(data.full_view_reach, 10)
        : 0;
      acc.clicks += data.clicks ? parseInt(data.clicks, 10) : 0;
      acc.reach += data.reach ? parseInt(data.reach, 10) : 0;
      acc.spend += data.spend ? parseFloat(data.spend) : 0;

      const leadCost = data.cost_per_action_type
        ? data.cost_per_action_type.find(
            (action) => action.action_type === 'lead'
          )
        : {};
      if (leadCost && leadCost.value) {
        acc.cplValues.push(parseFloat(leadCost.value));
      }

      return acc;
    },
    {
      frequency: 0,
      impressions: 0,
      full_view_impressions: 0,
      full_view_reach: 0,
      clicks: 0,
      reach: 0,
      spend: 0,
      cplValues: [],
    }
  );

  aggregatedData.cpl =
    aggregatedData.cplValues.length > 0
      ? aggregatedData.cplValues.reduce((sum, value) => sum + value, 0) /
        aggregatedData.cplValues.length
      : null;

  delete aggregatedData.cplValues;

  return aggregatedData;
};

const getFacebookLeadsByAdId = async (adId, pageAccessToken) => {
  try {
    const response = await axios.get(
      `https://graph.facebook.com/${graphVersion}/${adId}/leads`,
      {
        params: {
          access_token: pageAccessToken,
          fields: 'created_time,id,ad_id,form_id,field_data',
        },
      }
    );
    const leadsData = response.data.data || [];
    const leads =
      leadsData.length > 0 ? leadsData.map((lead) => mapLeadFields(lead)) : [];
    return leads;
  } catch (error) {
    logger.error('Error fetching leads by ad ID:', error.message || error);
    throw error;
  }
};

const getFacebookLeadByLeadgenId = async (leadgenId, pageAccessToken) => {
  try {
    const response = await axios.get(
      `https://graph.facebook.com/${graphVersion}/${leadgenId}`,
      {
        params: {
          access_token: pageAccessToken,
          fields: 'created_time,id,ad_id,form_id,field_data',
        },
      }
    );
    return response.data ? mapLeadFields(response.data) : null;
  } catch (error) {
    logger.error('Error fetching lead by leadgen ID:', error.message || error);
    throw error;
  }
};
const updateFacebookServiceKeys = async (userId) => {
  try {
    const user = await User.findByPk(userId);
    if (!user) {
      logger.error(`No user found with ID: ${userId}`);
      return { fb: 0, ig: 0 };
    }
    const campaignsByUserId = (
      await Campaign.findAll({
        where: {
          userId,
          status: {
            [Op.ne]: 'CLOSED',
          },
          isHidden: {
            [Op.ne]: true,
          },
        },
        attributes: ['id'],
      })
    ).map((campaign) => campaign.id);
    console.log({ campaignsByUserId });
    const userFbAccessToken = await ServiceKey.findOne({
      where: {
        userId,
        type: 'ad_account',
      },
    });
    console.log({ userFbAccessToken });
    const serviceKeys = await ServiceKey.findAll({
      where: { campaignId: campaignsByUserId },
    });
    console.log({ serviceKeys });
    const fbKeys = serviceKeys.filter((key) => key.type === 'fb_page');
    const igKeys = serviceKeys.filter(
      (key) => key.type === 'inst_business_account'
    );
    console.log({ fbKeys, igKeys });
    let fbUpdated = 0;
    let igUpdated = 0;
    await Promise.all(
      fbKeys.map(async (key) => {
        const newData = await getPageInfoByPageId(
          key.serviceId,
          userFbAccessToken.key
        );
        if (newData) {
          await ServiceKey.update(
            { key: newData.accessToken },
            {
              where: {
                serviceId: key.serviceId,
                service: key.service,
                type: key.type,
              },
            }
          );
          fbUpdated++;
        }
      })
    );
    await Promise.all(
      igKeys.map(async (key) => {
        const newData = await getInstagramBusinessAccount(
          key.serviceId,
          userFbAccessToken.key,
          true
        );
        if (newData) {
          await ServiceKey.update(
            { serviceKey: newData.accessToken },
            {
              where: {
                serviceId: key.serviceId,
                service: key.service,
                type: key.type,
              },
            }
          );
          igUpdated++;
        }
      })
    );
    console.log({
      fbUpdated,
      igUpdated,
      expired:
        campaignsByUserId.length !== 0 ? userFbAccessToken.expiredAt : null,
    });
    return {
      fb: fbUpdated,
      ig: igUpdated,
      expired:
        campaignsByUserId.length !== 0 ? userFbAccessToken.expiredAt : null,
    };
  } catch (err) {
    logger.error(`Error updating Facebook service keys: ${err.message || err}`);
    return { fb: 0, ig: 0 };
  }
};
const deleteFacebookAccountFromUser = async (userId) => {
  try {
    const updated = await updateFacebookServiceKeys(userId);
    await ServiceKey.destroy({ where: { userId, campaignId: null } });
    if (updated.expired) {
      return { endDate: updated.expired };
    }
    return true;
  } catch (err) {
    logger.error(
      `Error deleting Facebook account from user: ${err.message || err}`
    );
    return false;
  }
};
const getFacebookAccessTokenByUserId = async (userId) => {
  const serviceKey = await ServiceKey.findOne({
    where: {
      userId,
    },
  });
  return serviceKey.key;
};
const getLeadgenFormsByPageIdAndToken = async (
  id,
  accessToken,
  fields = ['id', 'name', 'status', 'leads']
) => {
  try {
    const response = await axios.get(
      `https://graph.facebook.com/${graphVersion}/${id}/leadgen_forms`,
      {
        params: {
          access_token: accessToken,
          fields: fields ? fields.join(',') : ['id', 'name', 'status', 'leads'],
        },
      }
    );
    return response.data.data || [];
  } catch (error) {
    logger.error(
      `Error fetching leadgen forms by page ID and access token: ${
        error.message || error
      }`
    );
    throw error;
  }
};
const getFacebookLeadgenFormsWithLeadsByPageList = async (
  pages,
  status = 'ACTIVE'
) => {
  const promises = pages.map(async (page) => {
    const { id, access_token: accessToken } = page;
    let pageLeadgenForms = await getLeadgenFormsByPageIdAndToken(
      id,
      accessToken
    );
    if (status) {
      pageLeadgenForms = pageLeadgenForms.filter(
        (form) => form.status === status
      );
    }
    return { leadgenForms: pageLeadgenForms, page };
  });
  return await Promise.all(promises);
};
module.exports = {
  getFacebookAdAccounts,
  getFacebookCampaigns,
  getFacebookAdsByCampaign,
  getFacebookAdCreative,
  getFacebookPages,
  getCampaignPosts,
  saveFacebookAccessToken,
  getFacebookAdAccountsByCampaignId,
  getFacebookAdCampaignsByAdAccountIdAndCampaignId,
  saveFacebookAdToCampaign,
  subscribeUserToWebhook,
  getAppAccessToken,
  getFacebookAdsByCampaignAndAdCampaign,
  handleMetaWebhook,
  getUserInfo,
  sendMetaMessage,
  getInstagramBusinessAccounts,
  getInstagramBusinessAccountsByCampaignId,
  saveInstagramToCampaign,
  saveInstagramAccessToken,
  getInsights,
  getUserMetaAdStats,
  getFacebookLeadsByAdId,
  getFacebookLeadByLeadgenId,
  getFacebookAdAccountsByUserId,
  getInstagramBusinessAccountsByUserId,
  deleteFacebookAccountFromUser,
  updateFacebookServiceKeys,
  getFacebookAccessTokenByUserId,
  getFacebookLeadgenFormsWithLeadsByPageList,
};
