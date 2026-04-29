const router = require('express').Router();
const {
  getHubspotAuthLinkWithUserId,
  exchangeHubspotCodeForToken,
  saveHubspotTokens,
  processHubspotUser,
  logoutHubspotByUserId,
  importLeadsFromHubSpot,
} = require('../services/hubspot-service');
const { FRONT_APP_URL } = require('../config/constants');
const userAuthMiddleware = require('../helpers/userAuthMiddleware');
/**
 * GET /api/integration/hubspot/login
 * @summary Hubspot login url
 * @tags Hubspot
 * @return {string} 200 - Link to authorize Hubspot
 * @return {object} 401 - Unauthorized error if user is not authenticated
 */
router.get('/login', async (req, res) => {
  const { userId } = req.query;
  if (!userId) {
    return res.status(400).json({ error: 'User ID is required' });
  }
  res.json({ url: getHubspotAuthLinkWithUserId(userId) });
});
/**
 * GET /api/integration/hubspot/logout
 * @summary Hubspot logout
 * @tags Hubspot
 * @return {boolean} 200 - status (true/false)
 * @return {object} 401 - Unauthorized error if user is not authenticated
 */
router.get('/logout', userAuthMiddleware, async (req, res) => {
  const userId = req.user.id;
  const isLogOutCorrect = await logoutHubspotByUserId(userId);
  res.json(isLogOutCorrect);
});
router.get('/callback', async (req, res) => {
  const { code, state: userId } = req.query;
  const accessToken = await exchangeHubspotCodeForToken(code);
  const isSavedHubspotAccessToken = await saveHubspotTokens(
    accessToken,
    userId
  );
  if (!isSavedHubspotAccessToken) {
    return res
      .status(500)
      .json({ error: 'Failed to save Hubspot access token' });
  }
  try {
    await importLeadsFromHubSpot(accessToken.accessToken, userId);
  } catch (err) {
    return res
      .status(500)
      .json({ error: `Failed to import leads from hubspot ${err.message}` });
  }
  res.redirect(`${FRONT_APP_URL}`);
});
/**
 * GET /api/integration/hubspot/sync
 * @summary Hubspot leads sync
 * @tags Hubspot
 * @return {string} 200 - Success message if sync is successful
 * @return {string} 400 - Message if sync fails
 * @return {object} 401 - Unauthorized error if user is not authenticated
 */
router.post('/sync', userAuthMiddleware, async (req, res) => {
  const { user } = req;
  const isSuccessSync = await processHubspotUser(user, true);
  res.status(isSuccessSync ? 200 : 403).json({
    message: isSuccessSync
      ? 'Hubspot synchronization completed'
      : 'Failed to synchronize Hubspot',
  });
});
module.exports = router;
