module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('ShortenedURLClicks', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.literal('uuid_generate_v4()'),
        allowNull: false,
        primaryKey: true,
      },
      shortenedURLId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'ShortenedURLs',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('ShortenedURLClicks');
  },
};
