module.exports = {
  up: (queryInterface, Sequelize) => {
    return Promise.all([
      queryInterface.addColumn('Users', 'firstName', {
        type: Sequelize.STRING,
      }),
      queryInterface.addColumn('Users', 'lastName', {
        type: Sequelize.STRING,
      }),
      queryInterface.addColumn('Users', 'phoneNumber', {
        type: Sequelize.STRING,
      }),
      queryInterface.addColumn('Users', 'country', {
        type: Sequelize.STRING,
      }),
      queryInterface.addColumn('Users', 'avatar', {
        type: Sequelize.STRING,
      }),
      queryInterface.addColumn('Users', 'isActive', {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      }),
      queryInterface.addColumn('Users', 'jobPosition', {
        type: Sequelize.STRING,
      }),
      queryInterface.addColumn('Users', 'companyName', {
        type: Sequelize.STRING,
      }),
      queryInterface.addColumn('Users', 'address', {
        type: Sequelize.STRING,
      }),
      queryInterface.addColumn('Users', 'linkedinUrl', {
        type: Sequelize.STRING,
      }),
      queryInterface.addColumn('Users', 'about', {
        type: Sequelize.STRING,
      }),
      queryInterface.addColumn('Users', 'campaignContext', {
        type: Sequelize.STRING,
      }),
    ]);
  },

  down: (queryInterface) =>
    Promise.all([
      queryInterface.removeColumn('Users', 'firstName'),
      queryInterface.removeColumn('Users', 'lastName'),
      queryInterface.removeColumn('Users', 'country'),
      queryInterface.removeColumn('Users', 'phoneNumber'),
      queryInterface.removeColumn('Users', 'avatar'),
      queryInterface.removeColumn('Users', 'isActive'),
      queryInterface.removeColumn('Users', 'jobPosition'),
      queryInterface.removeColumn('Users', 'companyName'),
      queryInterface.removeColumn('Users', 'address'),
      queryInterface.removeColumn('Users', 'linkedinUrl'),
      queryInterface.removeColumn('Users', 'about'),
      queryInterface.removeColumn('Users', 'campaignContext'),
    ]),
};
