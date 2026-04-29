module.exports = {
  up: (queryInterface, Sequelize) => {
    return Promise.all([
      queryInterface.addColumn('Campaigns', 'platforms', {
        type: Sequelize.ARRAY(Sequelize.STRING),
        defaultValue: [],
      }),
    ]);
  },

  down: (queryInterface) =>
    Promise.all([queryInterface.removeColumn('Campaigns', 'platforms')]),
};
