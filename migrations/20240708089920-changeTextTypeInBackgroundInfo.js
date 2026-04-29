module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('Campaigns', 'backgroundInfo', {
      type: Sequelize.STRING(2000),
      allowNull: false,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn('Campaigns', 'backgroundInfo', {
      type: Sequelize.STRING,
      allowNull: false,
    });
  },
};
