module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('TwilioPhones', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.literal('uuid_generate_v4()'),
        allowNull: false,
        primaryKey: true,
      },
      phoneNumber: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true,
      },
      sid: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true,
      },
      friendlyName: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM('available', 'assigned', 'sold'),
        defaultValue: 'available',
        allowNull: false,
      },
      region: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      capabilities: {
        type: Sequelize.JSON,
        allowNull: true,
      },
      purchaseDate: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      lastSyncDate: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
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

    // Add indexes
    await queryInterface.addIndex('TwilioPhones', ['phoneNumber'], {
      unique: true,
      name: 'twilio_phones_phone_number_idx',
    });

    await queryInterface.addIndex('TwilioPhones', ['sid'], {
      unique: true,
      name: 'twilio_phones_sid_idx',
    });
  },

  down: async (queryInterface) => {
    await queryInterface.dropTable('TwilioPhones');
  },
};
