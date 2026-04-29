const { User, PaymentMethod } = require('../models');
const {
  addStripePaymentMethodToStripeCustomer,
  setStripePrimaryPaymentMethod,
  getAllStripePaymentsMethodsByStripeCustomerId,
  deleteStripePaymentMethodByStripePaymentMethodId,
} = require('./stripe-service');
const logger = require('../config/logger');

const getByStripePaymentMethodId = async (id) => {
  try {
    return await PaymentMethod.findOne({
      where: { stripePaymentMethodId: id },
    });
  } catch (error) {
    throw new Error(`Failed to get PaymentCard by ID: ${error.message}`);
  }
};
const createOrUpdatePaymentCard = async (data) => {
  try {
    const existingCard = await getByStripePaymentMethodId(
      data.stripePaymentMethodId
    );
    let paymentMethod;
    if (!data.name || data.name === '') {
      data.name = 'Card';
    }

    if (existingCard) {
      const [, [updatedPaymentMethod]] = await PaymentMethod.update(data, {
        where: {
          stripePaymentMethodId: data.stripePaymentMethodId,
        },
        returning: true,
      });
      paymentMethod = updatedPaymentMethod;
    } else {
      paymentMethod = await PaymentMethod.create(data);
    }

    return paymentMethod;
  } catch (error) {
    throw new Error(
      `Failed to create or update PaymentMethod: ${error.message}`
    );
  }
};
const getByUserIdPaymentMethod = async (userId) => {
  try {
    return await PaymentMethod.findAll({
      where: {
        userId,
      },
    });
  } catch (error) {
    throw new Error(`Failed to get PaymentMethod by user ID: ${error.message}`);
  }
};
const setPrimaryCard = async (userId, stripePaymentMethodId) => {
  const user = await User.findByPk(userId);
  if (!user) return false;
  if (stripePaymentMethodId !== -1) {
    const cards = await getByUserIdPaymentMethod(userId);
    const newPrimaryCard = cards.find(
      (card) => card.stripePaymentMethodId === stripePaymentMethodId
    );
    if (!newPrimaryCard) return false;
    await Promise.all(
      cards.map(async (card) => {
        card.isDefault = card.stripePaymentMethodId === stripePaymentMethodId;
        await card.save();
      })
    );
    await setStripePrimaryPaymentMethod(
      user.stripeCustomerId,
      stripePaymentMethodId
    );
    return true;
  }
  const cards = await getByUserIdPaymentMethod(userId);
  if (cards && cards.length > 0) {
    cards[0].isDefault = true;
    await cards[0].save();
  }
  return true;
};
const addCardToUser = async (
  userId,
  stripePaymentMethodId,
  isDefault,
  name
) => {
  const user = await User.findByPk(userId);
  if (!user) return false;
  await addStripePaymentMethodToStripeCustomer(
    stripePaymentMethodId,
    user.stripeCustomerId
  );
  const paymentMethods = await getByUserIdPaymentMethod(userId);
  await createOrUpdatePaymentCard({
    userId,
    stripePaymentMethodId,
    name,
  });
  if (!paymentMethods || paymentMethods.length === 0 || isDefault) {
    await setPrimaryCard(userId, stripePaymentMethodId);
  }
  return true;
};
const getAllCardsByUserId = async (userId) => {
  const user = await User.findByPk(userId);
  if (!user) return false;
  const { stripeCustomerId } = user;
  const paymentMethods = await getAllStripePaymentsMethodsByStripeCustomerId(
    stripeCustomerId,
    'card'
  );
  const dbPaymentMethods = await getByUserIdPaymentMethod(userId);
  return paymentMethods.map((data) => {
    const dbPaymentMethod = dbPaymentMethods.find(
      (card) => card.stripePaymentMethodId === data.id
    );
    if (dbPaymentMethod) {
      data.isDefault = dbPaymentMethod.isDefault;
      data.name = dbPaymentMethod.name;
    } else {
      data.isDefault = false;
      data.name = 'Card';
    }
    return data;
  });
};

const deleteCardByPaymentMethodId = async (userId, stripePaymentMethodId) => {
  const user = await User.findByPk(userId);
  if (!user) return false;
  try {
    const paymentMethod = await getByStripePaymentMethodId(
      stripePaymentMethodId
    );
    if (paymentMethod.isDefault) {
      await setPrimaryCard(userId, -1);
    }
    await deleteStripePaymentMethodByStripePaymentMethodId(
      stripePaymentMethodId
    );
    await paymentMethod.destroy();
    return true;
  } catch (err) {
    logger.error(`Error: deleteCardByPaymentMethodId ${err}`);
    return false;
  }
};
const getByUserIdPrimaryPaymentMethod = async (userId) => {
  try {
    return await PaymentMethod.findOne({
      where: {
        userId,
        isDefault: true,
      },
    });
  } catch (error) {
    return null;
  }
};
module.exports = {
  addCardToUser,
  getAllCardsByUserId,
  setPrimaryCard,
  deleteCardByPaymentMethodId,
  getByUserIdPrimaryPaymentMethod,
};
