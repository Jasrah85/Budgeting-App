const base = require('./base');

module.exports = {
  ...base,
  plugins: [...(base.plugins ?? []), 'react', 'react-hooks'],
  extends: [
    ...(base.extends ?? []),
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
    'next/core-web-vitals',
  ],
  rules: {
    ...base.rules,
    'react/react-in-jsx-scope': 'off',
    'react/prop-types': 'off',
  },
  settings: {
    react: { version: 'detect' },
  },
  env: {
    ...base.env,
    browser: true,
  },
};
