const zapier = require('zapier-platform-core');
const App = require('../../index');
const appTester = zapier.createAppTester(App);
zapier.tools.env.inject();

describe('Trigger - New Chat', () => {
  it('loads chats without date filters', async () => {
    const email = process.env.ASTREAUX_EMAIL || 'bredrintech@gmail.com';
    const password = process.env.ASTREAUX_PASSWORD || 'Sabiere01!';
    const login = await appTester(App.authentication.sessionConfig.perform, {
      authData: { email, password },
    });
    const authData = { email, password, ...login };
    const results = await appTester(App.triggers.new_chat.operation.perform, {
      authData,
      inputData: { startDate: '2025-01-01', endDate: '2025-12-31' },
    });
    expect(Array.isArray(results)).toBe(true);
  });
});
