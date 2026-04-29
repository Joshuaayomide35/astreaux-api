module.exports = {
  up: (queryInterface, Sequelize) => {
    return Promise.all([
      queryInterface.addColumn('Users', 'askAdditionalInfo', {
        type: Sequelize.STRING,
        defaultValue: true,
      }),
    ]);
  },

  down: (queryInterface) =>
    Promise.all([queryInterface.removeColumn('Users', 'askAdditionalInfo')]),
};
