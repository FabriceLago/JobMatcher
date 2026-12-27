import securityRules from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'dev-dist/**/*', 'node_modules/**/*', 'src/**/*', 'server/**/*', 'server.ts', '*.ts', '*.tsx']
  },
  {
    ...securityRules.configs['flat/recommended'],
    files: ['**/*.rules']
  }
];
