/* eslint-disable no-case-declarations */
const router = require('express').Router();
const userAuthMiddleware = require('../helpers/userAuthMiddleware');

const {
  createUserSubscription,
  deactivateUserSubscription,
  processSubscriptionPaymentWebhook,
  updateUserSubscription,
} = require('../services/subscription-service');

/**
 * @typedef {object} SubscriptionPlan
 * @property {string} id - ID of the subscription plan
 * @property {string} name - Name of the subscription plan
 * @property {number} trialPeriodDays - Number of trial days
 * @property {string} stripeSubscriptionPlanId - Stripe subscription plan ID
 */

/**
 * @typedef {object} Subscription
 * @property {string} id - Subscription ID
 * @property {string} stripeSubscriptionId - Stripe subscription ID
 * @property {string} subscriptionPlanId - Associated subscription plan ID
 * @property {string} userId - ID of the user
 * @property {Date} createdAt - Creation date
 * @property {Date} updatedAt - Update date
 */
/**
 * @typedef {object} SubscriptionCreationRequest
 * @property {string} subscriptionPlanId - Subscription Plan ID
 */
/**
 * POST /api/subscriptions
 * @summary Create a subscription for the authenticated user
 * @tags Subscriptions
 * @param {SubscriptionCreationRequest} request.body.required - ID of the subscription plan
 * @return {object} 200 - The created subscription
 * @return {object} 404 - User or subscription plan not found
 * @return {object} 400 - User have exists active subscription
 * @return {object} 500 - Internal server error
 */
router.post('/', userAuthMiddleware, async (req, res) => {
  const { subscriptionPlanId } = req.body;
  const userId = req.user.id;

  // NEW: pass admin flag through to service
  const isAdmin = !!req.user.isAdmin;

  const responseData = await createUserSubscription(
    subscriptionPlanId,
    userId,
    { isAdmin }              // <-- added
  );

  res.status(responseData.status).json(responseData.message);
});

/**
 * POST /api/subscriptions/update
 * @summary Update a subscription for the authenticated user
 * @tags Subscriptions
 * @param {SubscriptionCreationRequest} request.body.required - ID of the subscription plan
 * @return {object} 200 - The created subscription
 * @return {object} 404 - User or subscription plan not found
 * @return {object} 400 - User have exists active subscription
 * @return {object} 500 - Internal server error
 */
router.post('/update', userAuthMiddleware, async (req, res) => {
  const { subscriptionPlanId } = req.body;
  const userId = req.user.id;

  // POST /api/subscriptions/update
  // Added
  const isAdmin = !!req.user.isAdmin;
  const responseData = await updateUserSubscription(subscriptionPlanId, userId, { isAdmin });

  res.status(responseData.status).json(responseData.message);
});

/**
 * DELETE /api/subscriptions
 * @summary Cancel the authenticated user's subscription
 * @tags Subscriptions
 * @return {void} 204 - Successfully canceled
 * @return {object} 404 - User or subscription not found
 * @return {object} 500 - Internal server error
 */
router.delete('/', userAuthMiddleware, async (req, res) => {
  const userId = req.user.id;
  const responseData = await deactivateUserSubscription(userId);
  res.status(responseData.status).json(responseData.message);
});

/**
 * DELETE /api/subscriptions/user/:userId
 * @summary Cancel a specific user's subscription by user ID
 * @tags Subscriptions
 * @param {string} userId.path.required - ID of the user
 * @return {void} 204 - Successfully canceled
 * @return {object} 404 - Subscription not found
 * @return {object} 500 - Internal server error
 */
router.delete('/user/:userId', userAuthMiddleware, async (req, res) => {
  const { userId } = req.params;
  const responseData = await deactivateUserSubscription(userId);
  res.status(responseData.status).json(responseData.message);
});

/**
 * POST /api/subscriptions/webhook
 * @summary Handle Stripe webhook events for subscriptions
 * @tags Subscriptions
 * @param {object} request.body.required - Stripe webhook event
 * @return {void} 200 - Successfully handled
 */
router.post('/webhook', async (req, res) => {
  const event = req.body;
  const responseData = await processSubscriptionPaymentWebhook(event);
  res.status(responseData.status).json(responseData.message);
});

module.exports = router;
