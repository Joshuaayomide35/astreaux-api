module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn(
      'Campaigns',
      'importFacebookLeadsCampaignId',
      {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'Campaigns',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      }
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn(
      'Campaigns',
      'importFacebookLeadsCampaignId'
    );
  },
};
