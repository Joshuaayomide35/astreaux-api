module.exports = {
  up: (queryInterface, Sequelize) => {
    return Promise.all([
      queryInterface.addColumn('Campaigns', 'region', {
        type: Sequelize.STRING,
        allowNull: true,
      }),
      queryInterface.addColumn('Campaigns', 'phoneId', {
        type: Sequelize.STRING,
        allowNull: true,
      }),
    ]);
  },

  down: (queryInterface) =>
    Promise.all([
      queryInterface.removeColumn('Campaigns', 'region'),
      queryInterface.removeColumn('Campaigns', 'phoneId'),
    ]),
};
