module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('EmailExamples', 'emailText', {
      type: Sequelize.STRING(2000),
      allowNull: false,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn('EmailExamples', 'emailText', {
      type: Sequelize.STRING,
      allowNull: false,
    });
  },
};
