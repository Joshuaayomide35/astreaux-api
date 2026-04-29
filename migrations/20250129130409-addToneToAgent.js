module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Agents', 'tone', {
      type: Sequelize.STRING,
      defaultValue: 'Normal',
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('Agents', 'tone');
  },
};
