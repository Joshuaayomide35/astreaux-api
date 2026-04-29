const router = require('express').Router();
const userAuthMiddleware = require('../helpers/userAuthMiddleware');
const {
  calendlyGenerateAuthUrl,
  calendlyExchangeCodeForTokens,
  saveCalendlyTokens,
  getCalendlyScheduledEventsByUserIdRequest,
  getCurrentCalendlyUserReq,
  calendlyLogoutByUserId,
} = require('../services/calendly-service');
const { FRONT_APP_URL } = require('../config/constants');

/**
 * GET /api/integration/calendly/auth/login
 * @summary Calendly login url
 * @tags Calendly
 * @return {string} 200 - Link to authorize Calendly
 * @return {object} 401 - Unauthorized error if user is not authenticated
 */
router.get('/auth/login', userAuthMiddleware, (req, res) => {
  const { id } = req.user;

  const loginUrl = calendlyGenerateAuthUrl(id);
  res.json({ link: loginUrl });
});

/**
 * GET /api/integration/calendly/auth/logout
 * @summary Calendly logout
 * @tags Calendly
 * @return {string} 200 - Success message if logout is successful
 * @return {object} 401 - Unauthorized error if user is not authenticated
 */
router.get('/auth/logout', userAuthMiddleware, async (req, res) => {
  const { id } = req.user;
  await calendlyLogoutByUserId(id);
  res.json({ status: 'success' });
});

/**
 * GET /api/integration/calendly/auth/callback
 * @summary Calendly callback endpoint
 * @tags Calendly
 * @param {string} code.query.required - Authorization code received from Calendly
 * @param {string} state.query - State parameter for CSRF protection
 * @return {string} 200 - OK
 * @return {string} 400 - Bad request if required query parameters are missing or invalid
 */
router.get('/auth/callback', async (req, res) => {
  const { code, state: userId } = req.query;
  const tokens = await calendlyExchangeCodeForTokens(code);
  await saveCalendlyTokens(tokens, userId);
  res.redirect(FRONT_APP_URL);
});

/**
 * GET /api/integration/calendly/events
 * @summary Get Calendly events for authenticated user
 * @tags Calendly
 * @return {array<object>} 200 - List of Calendly events
 * @return {object} 401 - Unauthorized error if user is not authenticated
 */
router.get('/events', userAuthMiddleware, async (req, res) => {
  const { id: userId } = req.user;
  const events = await getCalendlyScheduledEventsByUserIdRequest(userId);
  return res.status(events.status).json(events.message);
});
/**
 * GET /api/integration/calendly/profile
 * @summary Get Calendly user profile for authenticated user
 * @tags Calendly
 * @return {array<object>} 200 - List of Calendly events
 * @return {object} 401 - Unauthorized error if user is not authenticated
 */
router.get('/profile', userAuthMiddleware, async (req, res) => {
  const { id: userId } = req.user;
  const events = await getCurrentCalendlyUserReq(userId);
  return res.status(events.status).json(events.message);
});
module.exports = router;
