const { ADMIN_EMAIL, ADMIN_PASSWORD } = require('../config/constants');
const { User } = require('../models');
const {
  createStripeCustomerByUserEmailAndFirstAndLastName,
} = require('../services/stripe-service');

module.exports = {
  async up() {
    const customer = await createStripeCustomerByUserEmailAndFirstAndLastName({
      ADMIN_EMAIL,
      ADMIN_EMAIL,
      ADMIN_EMAIL,
    });
    await User.findOrCreate({
      where: { email: ADMIN_EMAIL },
      defaults: {
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        stripeCustomerId: customer.id,
        // role: ROLES.ADMIN,
      },
    });
  },

  down: () =>
    User.delete({
      where: { email: ADMIN_EMAIL },
    }),
};
