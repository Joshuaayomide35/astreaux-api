module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('ServiceKeys', 'userId', {
      type: Sequelize.UUID,
      allowNull: true,
      references: {
        model: 'Users',
        key: 'id',
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('ServiceKeys', 'userId');
  },
};
