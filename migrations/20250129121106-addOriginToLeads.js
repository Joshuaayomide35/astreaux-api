module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Leads', 'origin', {
      type: Sequelize.STRING,
      defaultValue: 'Manual',
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('Leads', 'origin');
  },
};
