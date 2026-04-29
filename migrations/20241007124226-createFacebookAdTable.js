// migrations/20241007130000-create-facebook-campaign.js
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('FacebookAds', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.literal('uuid_generate_v4()'),
        allowNull: false,
        primaryKey: true,
      },
      facebookAdId: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      facebookAdName: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'Campaign',
      },
      facebookCreativeId: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      campaignId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Campaigns',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      accountCredentialsId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'ServiceKeys',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      pageCredentialsId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'ServiceKeys',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('FacebookAds');
  },
};
