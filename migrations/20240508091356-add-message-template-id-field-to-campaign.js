module.exports = {
  up: (queryInterface, Sequelize) => {
    return Promise.all([
      queryInterface.addColumn('Campaigns', 'messageTemplateId', {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'MessageTemplates',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      }),
    ]);
  },

  down: (queryInterface) =>
    Promise.all([queryInterface.removeColumn('Campaigns', 'emailTemplateId')]),
};
