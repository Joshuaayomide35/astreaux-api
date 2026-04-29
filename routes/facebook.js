const router = require('express').Router();
const axios = require('axios');
const passport = require('passport');
const {
  FACEBOOK_CLIENT_ID,
  FACEBOOK_REDIRECT_URI,
  FACEBOOK_CLIENT_SECRET,
  FRONT_APP_URL,
  FACEBOOK_SCOPES,
} = require('../config/constants');
const {
  saveFacebookAccessToken,
  getFacebookAdCampaignsByAdAccountIdAndCampaignId,
  getFacebookAdsByCampaignAndAdCampaign,
  saveFacebookAdToCampaign,
  saveInstagramToCampaign,
  getFacebookAdAccountsByUserId,
  getInstagramBusinessAccountsByUserId,
  deleteFacebookAccountFromUser,
  updateFacebookServiceKeys,
} = require('../services/facebook/facebook-service');
const logger = require('../config/logger');
const userAuthMiddleware = require('../helpers/userAuthMiddleware');
const { syncFacebookLeads } = require('../services/facebook-form-lead-service');

/**
 * GET /api/integration/facebook/login
 * @summary Redirect to Facebook login
 * @tags Facebook
 * @return {string} 302 - Redirect URL to Facebook login
 * @return {object} 400 - Error response if campaignId is missing
 */
router.get('/login', passport.authenticate('jwt'), (req, res, next) => {
  try {
    const userId = req.user.id;
    // eslint-disable-next-line no-nested-ternary
    const state = `user-${userId}`;

    if (!state) {
      throw new Error('Missing userId or campaignId');
    }
    const loginUrl = `https://www.facebook.com/v16.0/dialog/oauth?client_id=${FACEBOOK_CLIENT_ID}&redirect_uri=${FACEBOOK_REDIRECT_URI}&state=${state}&scope=${FACEBOOK_SCOPES}`;
    res.json({ loginUrl });
  } catch (err) {
    next(err);
  }
});
/**
 * GET /api/integration/facebook/logout
 * @summary Log out from Facebook
 * @tags Facebook
 * @return {boolean} 200 - status (true/false)
 */
router.get('/logout', passport.authenticate('jwt'), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const tokenExpirationData = await deleteFacebookAccountFromUser(userId);
    res.json(tokenExpirationData);
  } catch (err) {
    next(err);
  }
});
/**
 * GET /api/integration/facebook/auth/callback
 * @summary Callback from Facebook after login
 * @tags Facebook
 * @param {string} code.query.required - auth code
 * @param {string} campaignId.query.required - campaign id
 * @return {string} 302 - Redirect to frontend application
 * @return {object} 500 - Error response if token exchange fails
 */

router.get('/auth/callback', async (req, res) => {
  const { code, state } = req.query;
  try {
    const tokenResponse = await axios.get(
      'https://graph.facebook.com/v22.0/oauth/access_token',
      {
        params: {
          client_id: FACEBOOK_CLIENT_ID,
          client_secret: FACEBOOK_CLIENT_SECRET,
          redirect_uri: FACEBOOK_REDIRECT_URI,
          code,
        },
      }
    );

    const longTokenResponse = await axios.get(
      'https://graph.facebook.com/v22.0/oauth/access_token',
      {
        params: {
          client_id: FACEBOOK_CLIENT_ID,
          client_secret: FACEBOOK_CLIENT_SECRET,
          grant_type: 'fb_exchange_token',
          fb_exchange_token: tokenResponse.data.access_token,
        },
      }
    );

    const { access_token: accessToken, expires_in: expiresIn } =
      longTokenResponse.data;
    console.log({ accessToken, expiresIn });
    let userId;
    let campaignId;
    if (state.startsWith('user-')) {
      userId = state.substring(5);
    }
    if (state.startsWith('campaign-')) {
      campaignId = state.substring(9);
    }
    console.log({ userId, campaignId });
    await saveFacebookAccessToken(
      { userId, campaignId },
      accessToken,
      expiresIn
    );
    if (userId) {
      await updateFacebookServiceKeys(userId);
    }
    res.redirect(`${FRONT_APP_URL}/`);
  } catch (error) {
    res.status(500).json({ error: 'Failed to exchange code for access token' });
  }
});

/**
 * FBAdAccount
 * @typedef {object} FBAdAccount
 * @property {string} id - The ID of the ad account (e.g., "act_237001376444999")
 * @property {string} name - The name of the ad account (e.g., "Walter Pijeaux")
 */
/**
 * GET /api/integration/facebook/adAccounts
 * @summary Retrieve Facebook ad accounts
 * @tags Facebook
 * @return {Array<FBAdAccount>} 200 - List of Facebook ad accounts
 * @return {object} 500 - Error response if retrieval fails
 */
router.get('/adAccounts', passport.authenticate('jwt'), async (req, res) => {
  const userId = req.user.id;
  try {
    const adAccounts = await getFacebookAdAccountsByUserId(userId);
    return res.json(adAccounts);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve Facebook ad accounts' });
  }
});
/**
 * IGBusinessAccount
 * @typedef {object} IGBusinessAccount
 * @property {string} id - The ID of the Instagram account (e.g., "17841464445379385")
 * @property {string} name - The name of the Instagram account (e.g., "Bredrin Technologies")
 */
/**
 * GET /api/integration/facebook/instagram
 * @summary Retrieve Instagram business accounts
 * @tags Facebook
 * @return {Array<IGBusinessAccount>} 200 - List of Instagram business accounts
 * @return {object} 500 - Error response if retrieval fails
 */
router.get('/instagram', passport.authenticate('jwt'), async (req, res) => {
  const userId = req.user.id;
  try {
    const adAccounts = await getInstagramBusinessAccountsByUserId(userId);
    return res.json(adAccounts);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve Facebook ad accounts' });
  }
});

/**
 * FBCampaign
 * @typedef {object} FBCampaign
 * @property {string} id - The ID of the ad campaign (e.g., "6670453844428")
 * @property {string} name - The name of the ad campaign (e.g., "[10/14/2024] Promoting UserTest")
 * @property {string} status - The status of the ad campaign (e.g., "ACTIVE")
 */
/**
 * GET /api/integration/facebook/adAccounts/{adAccountId}/campaigns
 * @summary Retrieve ad campaigns for a specific ad account and campaign
 * @tags Facebook
 * @param {string} adAccountId.path.required - Ad Account ID
 * @return {Array<FBCampaign>} 200 - List of ad campaigns
 * @return {object} 500 - Error response if retrieval fails
 */
router.get(
  '/adAccounts/:adAccountId/campaigns/',
  passport.authenticate('jwt'),
  async (req, res) => {
    try {
      const userId = req.user.id;
      const { adAccountId } = req.params;
      const adCampaigns =
        await getFacebookAdCampaignsByAdAccountIdAndCampaignId(
          adAccountId,
          userId,
          true
        );
      res.json(adCampaigns);
    } catch (error) {
      res
        .status(500)
        .json({ error: 'Failed to retrieve Facebook ad campaigns' });
    }
  }
);
/**
 * FBAd
 * @typedef {object} FBAd
 * @property {string} id - The ID of the ad (e.g., "6667001121328")
 * @property {string} name - The name of the ad (e.g., "Promoting lead generation: UserTest")
 */
/**
 * GET /api/integration/facebook/adCampaigns/{adCampaignId}/ads
 * @summary Retrieve ads for a specific ad campaign and campaign
 * @tags Facebook
 * @param {string} adCampaignId.path.required - Ad Campaign ID
 * @return {Array<FBAd>} 200 - List of ads
 * @return {object} 500 - Error response if retrieval fails
 */

router.get(
  '/adCampaigns/:adCampaignId/ads',
  passport.authenticate('jwt'),
  async (req, res) => {
    try {
      const userId = req.user.id;
      const { adCampaignId } = req.params;
      const ads = await getFacebookAdsByCampaignAndAdCampaign(
        adCampaignId,
        userId
      );
      res.json(ads);
    } catch (error) {
      res
        .status(500)
        .json({ error: 'Failed to retrieve Facebook ad campaigns' });
    }
  }
);
/**
 * FBConnectData
 * @typedef {object} FBConnectData
 * @property {string} campaignId - Campaign ID
 * @property {string} adAccountId - Ad Account ID
 * @property {string} adId - Ad ID
 */
/**
 * POST /api/integration/facebook/connect/ads
 * @summary Connect ad to a campaign
 * @tags Facebook
 * @param {FBConnectData} request.body.required - FBConnectData
 * @return {boolean} 200 - Success status (true)
 * @return {object} 500 - Error response if connection fails
 */
router.post('/connect/ads', passport.authenticate('jwt'), async (req, res) => {
  const { campaignId, adAccountId, adId } = req.body;
  try {
    const userId = req.user.id;
    const { status, message } = await saveFacebookAdToCampaign(
      campaignId,
      adAccountId,
      adId,
      userId
    );
    res.status(status).json(message);
  } catch (error) {
    logger.error('Error saving Facebook ad to campaign:', error);
    res.status(500).json({ error: error.message });
  }
});
/**
 * IGConnectData
 * @typedef {object} IGConnectData
 * @property {string} campaignId - Campaign ID
 * @property {string} accountId - Account ID
 */
/**
 * POST /api/integration/facebook/connect/instagram
 * @summary Connect Instagram account to a campaign
 * @tags Facebook
 * @param {IGConnectData} request.body.campaignId.required - IGConnectData
 * @return {boolean} 200 - Success status (true)
 * @return {object} 500 - Error response if connection fails
 */
router.post(
  '/connect/instagram',
  passport.authenticate('jwt'),
  async (req, res) => {
    const { campaignId, accountId } = req.body;
    try {
      const userId = req.user.id;
      const adAccounts = await saveInstagramToCampaign(
        campaignId,
        accountId,
        userId
      );
      res.json(adAccounts);
    } catch (error) {
      logger.error('Error saving Instagram account to campaign:', error);
      res.status(500).json({ error: error.message });
    }
  }
);
/**
 * GET /api/integration/facebook/leads/sync
 * @summary Hubspot leads sync
 * @tags Hubspot
 * @return {string} 200 - Success message if sync is successful
 * @return {string} 400 - Message if sync fails
 * @return {object} 401 - Unauthorized error if user is not authenticated
 */
router.post('/leads/sync', userAuthMiddleware, async (req, res) => {
  const { user } = req;
  const isSuccessSync = await syncFacebookLeads(user);
  res.status(isSuccessSync ? 200 : 403).json({
    message: isSuccessSync
      ? 'Facebook synchronization completed'
      : 'Failed to synchronize Facebook',
  });
});
module.exports = router;
