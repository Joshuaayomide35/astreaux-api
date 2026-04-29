const { campaignStatus, campaignTypes } = require('../utill/const');
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Campaigns', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV1,
        allowNull: false,
        primaryKey: true,
      },
      userId: {
        type: Sequelize.UUID,
        allowNull: false,
      },
      name: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      startDate: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      endDate: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      timeZone: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      productLink: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      launchTime: {
        type: Sequelize.TIME,
        allowNull: false,
      },
      goals: {
        type: Sequelize.STRING,
      },
      tone: {
        type: Sequelize.STRING,
      },
      backgroundInfo: {
        type: Sequelize.STRING,
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      isHidden: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      type: {
        type: Sequelize.STRING,
        defaultValue: campaignTypes.CUSTOM,
      },
      status: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: campaignStatus.NEW,
      },
      initialMessage: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('Campaigns');
  },
};
