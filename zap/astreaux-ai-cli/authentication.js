module.exports = {
  type: 'session',
  test: {
    url: 'https://app.astreaux.ai/api/users',
    method: 'GET',
  },
  connectionLabel: '{{bundle.authData.email}}',
  fields: [
    {
      helpText: 'Enter your account email used in Astreaux AI.',
      computed: false,
      key: 'email',
      required: true,
      label: 'Email',
      type: 'string',
    },
    {
      helpText: 'Enter your Astreaux AI account password.',
      computed: false,
      key: 'password',
      required: true,
      label: 'Password',
      type: 'password',
    },
  ],
  sessionConfig: {
    perform: async (z, bundle) => {
      const response = await z.request({
        url: 'https://app.astreaux.ai/api/login',
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json',
        },
        body: {
          email: bundle.authData.email,
          password: bundle.authData.password,
        },
      });
      if (response.status >= 400) {
        throw new z.errors.AuthenticationError('Invalid email or password.');
      }
      const data = response.json || {};
      if (!data || !data.accessToken) {
        throw new z.errors.AuthenticationError('Login did not return an access token.');
      }
      // Must return sessionKey for Session Auth; store token for later requests too
      return {
        sessionKey: data.accessToken,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        userId: data.userId,
      };
    },
  },
};
