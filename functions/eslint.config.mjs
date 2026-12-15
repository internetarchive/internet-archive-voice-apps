import globals from 'globals';
import neostandard from 'neostandard';
import chaiFriendly from 'eslint-plugin-chai-friendly';
import mocha from 'eslint-plugin-mocha';

export default [
  ...neostandard({ semi: true, ignores: ['node_modules/**'] }),
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2018,
      sourceType: 'commonjs',
      globals: {
        ...globals.node,
        ...globals.mocha,
      },
    },
    plugins: {
      'chai-friendly': chaiFriendly,
      mocha,
    },
    rules: {
      'chai-friendly/no-unused-expressions': 'error',
      '@stylistic/comma-dangle': 'off',
      'mocha/no-exclusive-tests': 'error',
      'no-unused-expressions': 'off',
    },
  },
];
