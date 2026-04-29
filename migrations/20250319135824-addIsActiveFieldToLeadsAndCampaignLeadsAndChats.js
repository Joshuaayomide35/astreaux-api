module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Leads', 'isActive', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });
    await queryInterface.addColumn('CampaignLeads', 'isActive', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });
    await queryInterface.addColumn('Chats', 'isActive', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('Leads', 'isActive');
    await queryInterface.removeColumn('CampaignLeads', 'isActive');
    await queryInterface.removeColumn('Chats', 'isActive');
  },
};
