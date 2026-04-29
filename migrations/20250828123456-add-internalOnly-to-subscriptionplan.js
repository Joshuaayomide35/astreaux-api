'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Add the "internalOnly" boolean column to SubscriptionPlans
    await queryInterface.addColumn('SubscriptionPlans', 'internalOnly', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
  },

  async down(queryInterface, Sequelize) {
    // Remove the column if we roll back
    await queryInterface.removeColumn('SubscriptionPlans', 'internalOnly');
  },
};
