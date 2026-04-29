const router = require('express').Router();
const userAuthMiddleware = require('../../helpers/userAuthMiddleware');
const {
  addCardToUser,
  setPrimaryCard,
  getAllCardsByUserId,
  deleteCardByPaymentMethodId,
} = require('../../services/payment-method-service');
const logger = require('../../config/logger');
/**
 * @typedef {object} PaymentMethod
 * @property {string} id - Unique ID of the payment method
 * @property {string} stripePaymentMethodId - Stripe payment method ID
 * @property {string} number - Masked card number
 * @property {string} expMonth - Expiration month of the card
 * @property {string} expYear - Expiration year of the card
 * @property {boolean} isDefault - Whether this is the primary payment method
 * @property {string} name - Name on the card
 */

/**
 * @typedef {object} AddPaymentMethodRequest
 * @property {string} stripePaymentMethodId - Stripe payment method ID
 * @property {boolean} isDefault - Whether this is the primary payment method
 * @property {string} name - Name on the card
 */

/**
 * POST /api/payments/methods
 * @summary Add a new payment method for the authenticated user
 * @tags Payments
 * @param {AddPaymentMethodRequest} request.body.required - Payment method details
 * @return {string} 200 - OK
 * @return {object} 500 - Internal server error
 */
router.post('/', userAuthMiddleware, async (req, res) => {
  try {
    const { stripePaymentMethodId, isDefault, name } = req.body;
    const userId = req.user.id;
    const result = await addCardToUser(
      userId,
      stripePaymentMethodId,
      isDefault,
      name
    );
    if (result) {
      res.status(200).json('OK');
    } else {
      res.status(500).json({ Error: 'Something went wrong' });
    }
  } catch (err) {
    const message = `Payment methods creation error: ${err.message}`;
    logger.error(message);
    res.status(500).json({ message });
  }
});
/**
 * @typedef {object} PaymentMethodCreationRequest
 * @property {string} stripePaymentMethodId - Subscription Plan ID
 */
/**
 * POST /api/payments/methods/primary
 * @summary Set a payment method as the primary for the authenticated user
 * @tags Payments
 * @param {PaymentMethodCreationRequest} request.body.required - Stripe payment method ID
 * @return {string} 200 - OK
 * @return {object} 500 - Internal server error
 */
router.post('/primary', userAuthMiddleware, async (req, res) => {
  try {
    const { stripePaymentMethodId } = req.body;
    const userId = req.user.id;
    const result = await setPrimaryCard(userId, stripePaymentMethodId);
    if (result) {
      res.status(200).json('OK');
    } else {
      res.status(500).json({ Error: 'Something went wrong' });
    }
  } catch (err) {
    const message = `Set primary payment method error: ${err}`;
    logger.error(message);
    res.status(500).json({ message });
  }
});

/**
 * GET /api/payments/methods/me
 * @summary Retrieve all payment methods for the authenticated user
 * @tags Payments
 * @return {PaymentMethod[]} 200 - List of payment methods
 * @return {object} 500 - Internal server error
 */
router.get('/me', userAuthMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await getAllCardsByUserId(userId);
    res.json(result);
  } catch (err) {
    const message = `Receive payment methods by auth user error: ${err}`;
    logger.error(message);
    res.status(500).json({ message });
  }
});

/**
 * DELETE /api/payments/methods/:stripePaymentMethodId
 * @summary Delete a payment method by its Stripe ID
 * @tags Payments
 * @param {string} stripePaymentMethodId.path.required - Stripe payment method ID
 * @return {void} 204 - Successfully deleted
 * @return {object} 500 - Internal server error
 */
router.delete(
  '/:stripePaymentMethodId',
  userAuthMiddleware,
  async (req, res) => {
    try {
      const userId = req.user.id;
      const { stripePaymentMethodId } = req.params;
      const result = await deleteCardByPaymentMethodId(
        userId,
        stripePaymentMethodId
      );
      if (result) {
        res.sendStatus(204);
      } else {
        res.status(500).json('Card not deleted!');
      }
    } catch (err) {
      const message = `Deletion payment method error: ${err}`;
      logger.error(message);
      res.status(500).json({ message });
    }
  }
);

module.exports = router;
