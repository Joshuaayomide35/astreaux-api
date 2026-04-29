module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Campaigns', 'agentId', {
      type: Sequelize.UUID,
      allowNull: true,
      references: {
        model: 'Agents',
        key: 'id',
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('Campaigns', 'agentId');
  },
};
