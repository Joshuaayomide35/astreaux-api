module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('ServiceLeads', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        allowNull: false,
        primaryKey: true,
      },
      serviceId: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      leadId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'Leads',
          key: 'id',
        },
      },
      service: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      campaignId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'Campaigns',
          key: 'id',
        },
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
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('ServiceLeads');
  },
};
