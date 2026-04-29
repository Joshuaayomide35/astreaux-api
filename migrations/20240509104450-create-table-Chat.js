module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Chats', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV1,
        allowNull: false,
        primaryKey: true,
      },
      leadId: {
        type: Sequelize.UUID,
        allowNull: false,
        unique: false,
        references: {
          model: 'Leads',
          key: 'id',
        },
      },
      campaignId: {
        type: Sequelize.UUID,
        allowNull: false,
        unique: false,
        references: {
          model: 'Campaigns',
          key: 'id',
        },
      },
      platform: {
        type: Sequelize.STRING,
        allowNull: false,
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
    await queryInterface.dropTable('Chats');
  },
};
