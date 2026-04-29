module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Messages', 'isSeen', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
    await queryInterface.addColumn('Messages', 'serviceId', {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('Messages', 'isSeen');
    await queryInterface.removeColumn('Messages', 'serviceId');
  },
};
