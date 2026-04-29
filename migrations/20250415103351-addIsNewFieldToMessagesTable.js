module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Messages', 'isNew', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('Messages', 'isNew');
  },
};
