const logger = require('../config/logger');
const {
  createStripeCustomerByUserEmailAndFirstAndLastName,
} = require('../services/stripe-service');
const { User } = require('../models');

module.exports = {
  async up(queryInterface, Sequelize) {
    const users = await User.findAll({ where: { stripeCustomerId: null } });
    const userPromises = users.map(
      async ({ id, email, firstName, lastName }) => {
        if (!email) return;

        try {
          const customer =
            await createStripeCustomerByUserEmailAndFirstAndLastName({
              email,
              firstName,
              lastName,
            });

          await queryInterface.sequelize.query(
            `UPDATE "Users"
             SET "stripeCustomerId" = :stripeCustomerId
             WHERE id = :userId`,
            {
              replacements: { stripeCustomerId: customer.id, userId: id },
            }
          );
        } catch (error) {
          logger.error(
            `Не вдалося створити Stripe-клієнта для користувача ${id}: ${error.message}`
          );
        }
      }
    );

    await Promise.all(userPromises);

    await queryInterface.changeColumn('Users', 'stripeCustomerId', {
      type: Sequelize.STRING,
      allowNull: false,
    });
  },

  async down() {
    // Відкат не потрібен
  },
};
