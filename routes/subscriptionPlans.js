/* eslint-disable complexity */
/* eslint-disable consistent-return */
const router = require('express').Router();

const { isUUID } = require('validator');
const { SubscriptionPlan } = require('../models');
const adminAuthMiddleware = require('../helpers/adminAuthMiddleware');
const userAuthMiddleware = require('../helpers/userAuthMiddleware');
const { createNewSubscriptionPlan } = require('../services/stripe-service');
/**
 * @typedef {object} SubscriptionPlanRequest
 * @property {string} name.required - subscription name
 * @property {string} description - subscription description
 * @property {string} price.required  - subscription price
 * @property {string} interval.required  - interval of subscription
 * @property {string} trialPeriodDays  - trial period days of subscription
 * @property {string} isTrialPeriodAllowed.required  - is trial period allowed
 */

/**
 * POST /api/subscriptionPlans
 * @summary Create a new SubscriptionPlan
 * @tags SubscriptionPlan
 * @security JWT
 * @param {SubscriptionPlanRequest} request.body - SubscriptionPlanRequest object to be created
 * @return {SubscriptionPlan} 200 - The created Subscription Plan
 * @return {Error} 400 - Invalid request data
 * @return {Error} 404 - SubscriptionPlan not found
 * @return {Error} 500 - Server error
 */
router.post('/', adminAuthMiddleware, async (req, res) => {
  const {
    name,
    description,
    price,
    interval,
    trialPeriodDays,
    isTrialPeriodAllowed,
  } = req.body;

  try {
    if (!name || !price || !interval) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }

    const stripeSubscriptionPlan = await createNewSubscriptionPlan({
      amountCurrency: parseFloat(price),
      interval,
      isTrialPeriodAllowed,
      trialPeriodDays,
      productName: name,
    });
    if (!stripeSubscriptionPlan) {
      res.status(500).json({ error: 'Failed to create a subscription plan' });
      return;
    }
    const subscriptionPlan = await SubscriptionPlan.create({
      stripeSubscriptionPlanId: stripeSubscriptionPlan.id,
      name,
      description,
      price,
      interval,
      trialPeriodDays,
      isTrialPeriodAllowed,
    });

    res.json(subscriptionPlan);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
/**
 * GET /api/subscriptionPlans
 * @summary Get all subscription plans
 * @tags SubscriptionPlan
 * @security JWT
 * @return {Array<SubscriptionPlan>} 200 - The created Subscription Plan
 * @return {Error} 400 - Invalid request data
 * @return {Error} 404 - SubscriptionPlan not found
 * @return {Error} 500 - Server error
 */
router.get('/', userAuthMiddleware, async (req, res) => {
  const { interval } = req.query;

  try {
    const where = { isActive: true };

    if (interval) {
      where.interval = interval;
    }

    // Added by Chris 8/30
    // Hide internal plans for non-admins
    if (!req.user?.isAdmin) {
      where.internalOnly = false;
    }

    const subscriptionPlans = await SubscriptionPlan.findAll({ where });

    // Keep existing feature sort if you have it
    const plans = subscriptionPlans.map((plan) => {
      if (plan.features) {
        plan.features = plan.features.sort((a, b) => a.position - b.position);
      }
      return plan;
    });
    // End of MOdified by Chris

    res.json(plans);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /api/subscriptionPlans/:id
 * @summary Delete a SubscriptionPlan
 * @tags SubscriptionPlan
 * @security JWT
 * @param {string} id.path - id of the SubscriptionPlan
 * @return {string} 200 - The deleted Subscription Plan
 * @return {Error} 400 - Invalid request data
 * @return {Error} 404 - SubscriptionPlan not found
 * @return {Error} 500 - Server error
 */
router.delete('/:id', adminAuthMiddleware, async (req, res) => {
  const { id } = req.params;
  if (!isUUID(id)) {
    res.status(400).json({ error: 'Invalid id!' });
    return;
  }
  try {
    const subscriptionPlan = await SubscriptionPlan.findByPk(id);
    if (!subscriptionPlan) {
      res.status(404).json({ error: 'Subscription plan not found!' });
      return;
    }
    subscriptionPlan.isActive = false;
    subscriptionPlan.save();
    res.json('Deleted!');
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

//  Changed all of Put 9/1
/**
 * PUT /api/subscriptionPlans/:id
 * @summary Update a SubscriptionPlan
 * @tags SubscriptionPlan
 * @security JWT
 * @param {SubscriptionPlanRequest} request.body - SubscriptionPlanRequest object to be created
 * @param {string} id.path - id of the SubscriptionPlan
 * @return {SubscriptionPlan} 200 - The created Subscription Plan
 * @return {Error} 400 - Invalid request data
 * @return {Error} 404 - SubscriptionPlan not found
 * @return {Error} 500 - Server error
 */
router.put('/:id', adminAuthMiddleware, async (req, res) => {
  const { id } = req.params;
  const {
    name,
    description,
    price,
    interval,
    trialPeriodDays,
    isTrialPeriodAllowed,
  } = req.body;

  try {
    // Only allow updates on active plans; prevents editing archived ones
    const subscriptionPlan = await SubscriptionPlan.findOne({
      where: { id, isActive: true },
    });
    if (!subscriptionPlan) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    // ---- Resolve final values (keep existing if not provided) ----
    // This prevents sending undefined values to Stripe/DB
    const nameToSave = name || subscriptionPlan.name;
    const intervalToSave = interval || subscriptionPlan.interval;

    // Use explicit null/undefined checks so price=0 is allowed
    const priceToSave =
      price !== undefined && price !== null ? price : subscriptionPlan.price;

    const trialPeriodDaysToSave =
      trialPeriodDays !== undefined && trialPeriodDays !== null
        ? trialPeriodDays
        : subscriptionPlan.trialPeriodDays;

    // ---- Create a NEW Stripe Price for the updated plan ----
    // Use the resolved (safe) values so we never pass NaN/undefined
    const stripeSubscriptionPlan = await createNewSubscriptionPlan({
      amountCurrency: parseFloat(priceToSave), // avoid NaN if price omitted
      interval: intervalToSave,
      isTrialPeriodAllowed: !!isTrialPeriodAllowed, // normalize to boolean
      trialPeriodDays: trialPeriodDaysToSave,
      productName: nameToSave,
    });

    if (!stripeSubscriptionPlan) {
      return res.status(400).json({ error: 'Invalid data!' });
    }

    // ---- Archive the old plan and create a fresh DB row ----
    // Stripe prices are immutable; we version plans in our DB as well.
    subscriptionPlan.isActive = false;
    await subscriptionPlan.save();

    const newSubscriptionPlan = await SubscriptionPlan.create({
      stripeSubscriptionPlanId: stripeSubscriptionPlan.id,
      name: nameToSave,
      description,
      price: priceToSave,
      interval: intervalToSave,
      trialPeriodDays: trialPeriodDaysToSave,
      isTrialPeriodAllowed: !!isTrialPeriodAllowed, // store as boolean
    });

    res.json(newSubscriptionPlan);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
