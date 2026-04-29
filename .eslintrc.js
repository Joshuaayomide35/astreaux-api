module.exports = {
  extends: [
    'airbnb-base',
    'plugin:node/recommended',
    'plugin:prettier/recommended',
  ],
  env: {
    es6: true,
    commonjs: true,
    node: true,
  },
  plugins: ['prettier'],
  parserOptions: {
    ecmaVersion: 2020,
    sourceType: 'module',
    ecmaFeatures: {
      impliedStrict: true,
    },
  },
  rules: {
    'import/prefer-default-export': 0,
    'no-param-reassign': 0,
    'no-underscore-dangle': 0,
    complexity: [2, { max: 12 }],
    'max-depth': [2, { max: 3 }],
    'node/exports-style': [2, 'module.exports'],
    'node/file-extension-in-import': [2, 'never'],
    // eslint-disable-next-line import/extensions,global-require
    'prettier/prettier': ['error', require('./.prettierrc.js')],
    'func-names': ['error', 'never'],
    'no-return-await': 0,
    'no-plusplus': 0,
  },
};
