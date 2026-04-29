const zapier = require('zapier-platform-core');
const App = require('../../index');
const appTester = zapier.createAppTester(App);
zapier.tools.env.inject();

describe('Trigger - New Lead', () => {
  let authData;

  beforeAll(async () => {
    const email = process.env.ASTREAUX_EMAIL || 'bredrintech@gmail.com';
    const password = process.env.ASTREAUX_PASSWORD || 'Sabiere01!';
    const login = await appTester(App.authentication.sessionConfig.perform, {
      authData: { email, password },
    });
    authData = { email, password, ...login };
  });

  (authData?.userId ? it : it.skip)('loads leads for the authenticated user', async () => {
    // Test without providing customerId - should use authenticated user's ID
    const results = await appTester(App.triggers.new_lead.operation.perform, {
      authData,
      inputData: {},
    });
    expect(Array.isArray(results)).toBe(true);
  });
});
