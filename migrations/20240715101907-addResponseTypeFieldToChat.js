module.exports = {
  up: (queryInterface, Sequelize) => {
    return Promise.all([
      queryInterface.addColumn('Chats', 'responseType', {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'BOT',
      }),
    ]);
  },

  down: (queryInterface) =>
    Promise.all([queryInterface.removeColumn('Chats', 'responseType')]),
};
