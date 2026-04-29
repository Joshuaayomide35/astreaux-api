module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('ChatSummaryCaches', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV1,
        allowNull: false,
        primaryKey: true,
      },
      lastMessageDate: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      summaryText: {
        type: Sequelize.STRING(2000),
        allowNull: false,
      },
      chatId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Chats',
          key: 'id',
        },
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
      },
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('ChatSummaryCaches');
  },
};
