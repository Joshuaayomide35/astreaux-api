const {
  Subscription,
  SubscriptionPlan,
  User,
  FeatureUsage,
} = require('../models');
const { subscriptionStatus } = require('../utill/mapper');
const { getByUserIdPrimaryPaymentMethod } = require('./payment-method-service');
const {
  createStripeSubscription,
  cancelStripeSubscription,
  getInvoiceByInvoiceId,
} = require('./stripe-service');
const {
  sendTrialStart,
  sendPaymentSuccessNotification,
  sendFailedPaymentSuccessNotification,
  sendCanceledSubscriptionNotification,
} = require('./email-service');

const getSubscriptionByUserId = async (userId) => {
  return await Subscription.findOne({
    where: { userId },
    include: [
      {
        model: SubscriptionPlan,
        as: 'subscriptionPlan',
        include: ['features'],
      },
    ],
  });
};
const processUserSubscriptionByStatus = async (
  status,
  stripeSubscriptionId
) => {
  if (
    status === subscriptionStatus.PAYMENT_EXPIRED ||
    status === subscriptionStatus.CANCELED
  ) {
    await Subscription.update(
      { isActive: false },
      {
        where: {
          stripeSubscriptionId,
        },
      }
    );
  }
};
// Changed to accept isadmin
// REPLACEMENT: createUserSubscription with admin/internal gating + relaxed PM rules
const createUserSubscription = async (
  subscriptionPlanId,
  userId,
  { isAdmin = false } = {}
) => {
  try {
    const user = await User.findByPk(userId);
    if (!user) {
      return { status: 404, message: { message: 'User not found!' } };
    }
    if (user.subscription) {
      return {
        status: 400,
        message: {
          message: `User have exist subscription - ${user.subscription.subscriptionPlan.name}`,
        },
      };
    }

    // ensure plan exists AND is active
    // New subs plan find
    const subscriptionPlan = await SubscriptionPlan.findOne({
      where: { id: subscriptionPlanId, isActive: true },
      include: ['features'],
    });
    if (!subscriptionPlan) {
      return {
        status: 404,
        message: { message: 'Subscription plan not found' },
      };
    }

    // 1) Block non-admins from internal-only plans
    if (subscriptionPlan.internalOnly && !isAdmin) {
      return { status: 403, message: { message: 'Plan not available' } };
    }

    // 2) Only require a payment method for non-admins on paid, no-trial plans
    const trialDays = subscriptionPlan.trialPeriodDays || 0;
    const isPaid = Number(subscriptionPlan.price) > 0;
    const requiresPM = isPaid && trialDays === 0 && !isAdmin;

    if (requiresPM) {
      const pm = await getByUserIdPrimaryPaymentMethod(user.id);
      if (!pm) {
        return {
          status: 404,
          message: { message: 'No primary payment method found' },
        };
      }
    }

    // 3) Create Stripe subscription (admins/$0/trial paths can skip card)
    const subscription = await createStripeSubscription(
      user.stripeCustomerId,
      subscriptionPlan.stripeSubscriptionPlanId,
      trialDays
    );

    if (['active', 'trialing'].includes(subscription.status)) {
      const createdSubscription = await Subscription.create({
        stripeSubscriptionId: subscription.id,
        subscriptionPlanId,
        userId,
        invoiceHosted: subscription.latest_invoice.hosted_invoice_url,
        invoicePdf: subscription.latest_invoice.invoice_pdf,
      });

      const featureUsagesCreationData = [];
      subscriptionPlan.features.map((feature) =>
        featureUsagesCreationData.push({
          subscriptionId: createdSubscription.id,
          featureId: feature.id,
        })
      );
      await FeatureUsage.bulkCreate(featureUsagesCreationData);
    }

    switch (subscription.status) {
      case 'trialing':
        sendTrialStart({
          to: user.email,
          subscriptionName: subscriptionPlan.name,
          invoice: subscription.latest_invoice.hosted_invoice_url,
        }).catch();
        break;
      case 'active':
        sendPaymentSuccessNotification({
          to: user.email,
          subscriptionName: subscriptionPlan.name,
          invoice: subscription.latest_invoice.hosted_invoice_url,
        }).catch();
        break;
      default:
        sendFailedPaymentSuccessNotification({
          to: user.email,
          subscriptionName: subscriptionPlan.name,
        }).catch();
    }

    return {
      status: 200,
      message: {
        message: `Subscription ${subscriptionPlan.name} created successfully`,
        invoiceHosted: subscription.latest_invoice.hosted_invoice_url,
        invoicePdf: subscription.latest_invoice.invoice_pdf,
      },
    };
  } catch (error) {
    return { status: 500, message: { message: error.message } };
  }
};
// replaced above

const deactivateUserSubscription = async (userId) => {
  try {
    const user = await User.findByPk(userId);
    if (!user) {
      return { status: 404, message: { message: 'User not found!' } };
    }
    const subscription = await Subscription.findOne({
      where: { userId },
    });
    if (!subscription) {
      return { status: 404, message: { message: 'Subscription not found' } };
    }
    await cancelStripeSubscription(subscription.stripeSubscriptionId);
    subscription.isActive = false;
    await subscription.save();
    sendCanceledSubscriptionNotification({ to: user.email }).catch();
    return {
      status: 204,
      message: { message: 'Subscription canceled successfully' },
    };
  } catch (error) {
    return { status: 500, message: { message: error.message } };
  }
};
const processSubscriptionPaymentWebhook = async (event) => {
  switch (event.type) {
    case 'invoice.payment_succeeded': {
      const invoice = event.data.object;
      const stripeCustomerId = invoice.customer;
      const user = await User.findOne({ where: { stripeCustomerId } });

      if (!user) {
        return {
          status: 404,
          message: {
            message: `User not found by ${stripeCustomerId} stripe customer id`,
          },
        };
      }
      try {
        const stripeInvoice = await getInvoiceByInvoiceId(invoice.id);
        const invoicePdf = stripeInvoice.invoice_pdf;
        const invoiceHosted = stripeInvoice.hosted_invoice_url;
        let existsSubscription = await Subscription.findOne({
          where: { userId: user.id },
          include: [
            {
              model: SubscriptionPlan,
              as: 'subscriptionPlan',
              include: ['features'],
            },
          ],
        });
        if (!existsSubscription)
          return {
            status: 404,
            message: {
              message: `No active subscription found for ${user.id} user!`,
            },
          };
        existsSubscription.isActive = false;
        await existsSubscription.save();
        let { subscriptionPlanId } = existsSubscription;

        if (invoice.subscription !== existsSubscription.stripeSubscriptionId) {
          existsSubscription = await Subscription.findOne({
            where: { stripeSubscriptionId: invoice.subscription },
            include: [
              {
                model: SubscriptionPlan,
                as: 'subscriptionPlan',
                include: ['features'],
              },
            ],
          });
          subscriptionPlanId =
            existsSubscription.subscriptionPlanId || subscriptionPlanId;
        }
        const createdSubscription = await Subscription.create({
          stripeSubscriptionId:
            invoice.subscription || existsSubscription.stripeSubscriptionId,
          subscriptionPlanId,
          userId: user.id,
          invoicePdf,
          invoiceHosted,
        });
        const featureUsagesCreationData = [];
        existsSubscription.subscriptionPlan.features.map((feature) =>
          featureUsagesCreationData.push({
            subscriptionId: createdSubscription.id,
            featureId: feature.id,
          })
        );
        await FeatureUsage.bulkCreate(featureUsagesCreationData);
      } catch (error) {
        return { status: 500, message: { message: error.message } };
      }
      break;
    }

    default:
      break;
  }

  return { status: 500, message: 'Failed webhook processed' };
};
const updateUserSubscription = async (subscriptionPlanId, userId, { isAdmin = false } = {}) => {
    const deactivatedSubscriptionResponseData = await deactivateUserSubscription(
    userId
  );
  if (
    deactivatedSubscriptionResponseData.status !== 204 &&
    deactivatedSubscriptionResponseData.status !== 404
  ) {
    return deactivatedSubscriptionResponseData;
  }
  return createUserSubscription(subscriptionPlanId, userId, { isAdmin });
};
module.exports = {
  getSubscriptionByUserId,
  processUserSubscriptionByStatus,
  createUserSubscription,
  deactivateUserSubscription,
  processSubscriptionPaymentWebhook,
  updateUserSubscription,
};
