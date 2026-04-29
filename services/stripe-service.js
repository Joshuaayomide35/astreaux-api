const { STRIPE_SECRET_KEY } = require('../config/constants');
const logger = require('../config/logger');
const { stripeSubscriptionStatusMapper } = require('../utill/mapper');
const stripe = require('stripe')(STRIPE_SECRET_KEY);

const createStripeCustomerByUserEmailAndFirstAndLastName = async ({
  email,
  firstName,
  lastName,
}) => {
  return await stripe.customers.create({
    email,
    name: `${firstName} ${lastName}`,
  });
};

const getAllStripePaymentsMethodsByStripeCustomerId = async (
  stripeCustomerId,
  paymentType = 'card'
) => {
  return (
    await stripe.customers.listPaymentMethods(stripeCustomerId, {
      type: paymentType,
    })
  ).data;
};
const addStripePaymentMethodToStripeCustomer = async (
  stripePaymentMethodId,
  stripeCustomerId
) => {
  return await stripe.paymentMethods.attach(stripePaymentMethodId, {
    customer: stripeCustomerId,
  });
};
const deleteStripePaymentMethodByStripePaymentMethodId = async (
  stripePaymentMethodId
) => {
  return await stripe.paymentMethods.detach(stripePaymentMethodId);
};
const setStripePrimaryPaymentMethod = async (
  stripeCustomerId,
  stripePaymentMethodId
) => {
  await stripe.customers.update(stripeCustomerId, {
    invoice_settings: {
      default_payment_method: stripePaymentMethodId,
    },
  });
};
const createStripeSubscription = async (
  stripeCustomerId,
  subscriptionPlanId,
  trialDays,
  expand = ['latest_invoice.payment_intent']
) => {
  const subscriptionParams = {
    customer: stripeCustomerId,
    items: [{ price: subscriptionPlanId }],
    expand,
  };
  if (trialDays > 0) {
    const trialEnd = Math.floor(Date.now() / 1000) + trialDays * 24 * 60 * 60;
    subscriptionParams.trial_end = trialEnd;
    subscriptionParams.cancel_at = trialEnd;
  }

  return await stripe.subscriptions.create(subscriptionParams);
};
const cancelStripeSubscription = async (stripeSubscriptionId) => {
  return await stripe.subscriptions.cancel(stripeSubscriptionId);
};
const createNewSubscriptionPlan = async ({
  amountCurrency,
  interval,
  isTrialPeriodAllowed,
  trialPeriodDays,
  productName,
  currency = 'usd',
}) => {
  const recurring = {
    interval,
  };

  if (isTrialPeriodAllowed) {
    recurring.trial_period_days = trialPeriodDays;
  }

  const unitAmount = Math.round(amountCurrency * 100);
  return await stripe.prices.create({
    currency,
    unit_amount: unitAmount,
    recurring,
    product_data: {
      name: productName,
    },
  });
};
const getStripeSubscriptionStatusBySubscriptionId = async (
  stripeSubscriptionId
) => {
  const status = { status: 'unknown', endDateTime: 0 };
  try {
    const subscription = await stripe.subscriptions.retrieve(
      stripeSubscriptionId
    );
    status.status = stripeSubscriptionStatusMapper(subscription.status);
    status.endDateTime = subscription.current_period_end * 1000;
    require('./subscription-service')
      .processUserSubscriptionByStatus(status.status, stripeSubscriptionId)
      .then()
      .catch();
  } catch (e) {
    logger.error(
      `Error fetching stripe subscription by stripeCustomerId: ${
        e.message || 'Unknown error'
      }`
    );
  }
  return status;
};
const getInvoiceByInvoiceId = async (stripeInvoiceId) => {
  return stripe.invoices.retrieve(stripeInvoiceId);
};
module.exports = {
  createStripeCustomerByUserEmailAndFirstAndLastName,
  getAllStripePaymentsMethodsByStripeCustomerId,
  deleteStripePaymentMethodByStripePaymentMethodId,
  addStripePaymentMethodToStripeCustomer,
  setStripePrimaryPaymentMethod,
  createStripeSubscription,
  cancelStripeSubscription,
  createNewSubscriptionPlan,
  getStripeSubscriptionStatusBySubscriptionId,
  getInvoiceByInvoiceId,
};
