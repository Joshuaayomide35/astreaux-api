module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('FeatureUsages', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      subscriptionId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Subscriptions',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      featureId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'PlanFeatures',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      currentUsage: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        allowNull: false,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
      },
    });

    await queryInterface.addIndex('FeatureUsages', {
      fields: ['subscriptionId', 'featureId'],
      unique: true,
      name: 'unique_subscription_feature',
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeIndex(
      'FeatureUsages',
      'unique_subscription_feature'
    );
    await queryInterface.dropTable('FeatureUsages');
  },
};
