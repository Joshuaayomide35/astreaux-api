module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('PlanFeatures', 'position', {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 999,
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('PlanFeatures', 'position');
  },
};
