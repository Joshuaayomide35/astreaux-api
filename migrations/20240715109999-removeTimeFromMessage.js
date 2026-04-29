module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.removeColumn('Messages', 'time', {
      type: Sequelize.STRING(2000),
      allowNull: false,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.addColumn('Messages', 'time', {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    });
  },
};
