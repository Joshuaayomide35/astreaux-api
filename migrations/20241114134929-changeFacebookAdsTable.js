module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('FacebookAds', 'adMessage', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn('FacebookAds', 'adName', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn('FacebookAds', 'adLink', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn('FacebookAds', 'leadGenFormId', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn('FacebookAds', 'allowedPlatforms', {
      type: Sequelize.ARRAY(Sequelize.STRING),
      allowNull: true,
      defaultValue: [],
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('FacebookAds', 'adMessage');
    await queryInterface.removeColumn('FacebookAds', 'adName');
    await queryInterface.removeColumn('FacebookAds', 'adLink');
    await queryInterface.removeColumn('FacebookAds', 'leadGenFormId');
    await queryInterface.removeColumn('FacebookAds', 'leadGenFormId');
  },
};
