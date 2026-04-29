module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('ServiceKeys', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.literal('uuid_generate_v1()'),
        allowNull: false,
        primaryKey: true,
      },
      type: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      service: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      key: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      expiredAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      serviceId: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      campaignId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'Campaigns',
          key: 'id',
        },
      },
      name: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      isNeedWebhook: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      isWebhookSubscribe: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('ServiceKeys');
  },
};
