const zapier = require('zapier-platform-core');
const App = require('../../index');
const appTester = zapier.createAppTester(App);
zapier.tools.env.inject();

describe('Action - Create Lead', () => {
  let authData;
  let customerId;
  let createdLeadId;

  beforeAll(async () => {
    const email = process.env.ASTREAUX_EMAIL || 'bredrintech@gmail.com';
    const password = process.env.ASTREAUX_PASSWORD || 'Sabiere01!';
    const login = await appTester(App.authentication.sessionConfig.perform, {
      authData: { email, password },
    });
    authData = { email, password, ...login };

    // Get a customer ID from existing users
    customerId = process.env.ASTREAUX_CUSTOMER_ID;
    if (!customerId) {
      const users = await appTester(App.triggers.get_all_users.operation.perform, {
        authData,
        inputData: {},
      });
      if (Array.isArray(users) && users.length > 0) {
        const u = users[0];
        customerId = u.id || u.userId || u._id;
      }
    }
  });

  const maybe = () => (customerId ? it : it.skip);

  maybe()('creates a lead', async () => {
    const result = await appTester(App.creates.create_lead.operation.perform, {
      authData,
      inputData: {
        customerId,
        name: `Zapier Test Lead ${Date.now()}`,
        email: `testlead${Date.now()}@example.com`,
        phone: '+1234567890',
        tags: ['zapier', 'test'],
      },
    });
    expect(result).toBeDefined();
    expect(result.id || result._id).toBeDefined();
    createdLeadId = result.id || result._id;
  });
});
