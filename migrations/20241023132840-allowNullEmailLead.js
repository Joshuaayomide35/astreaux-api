module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.changeColumn('Leads', 'email', {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.changeColumn('Leads', 'email', {
      type: Sequelize.STRING,
      allowNull: false,
    });
  },
};
