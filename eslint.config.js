import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Helper to load package.json and get workspace paths for ignoring
function getWorkspaceIgnores() {
  try {
    const rootPkg = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf-8'));
    const workspaces = rootPkg.workspaces || [];
    return workspaces.flatMap((pattern) => {
      // Simple glob: packages/* -> ignore all node_modules inside each package
      if (pattern.includes('*')) {
        const base = pattern.replace('/*', '');
        return [`${base}/*/node_modules/**`, `${base}/*/dist/**`, `${base}/*/.next/**`];
      }
      return [`${pattern}/node_modules/**`, `${pattern}/dist/**`];
    });
  } catch {
    return [];
  }
}

export default [
  {
    ignores: ['node_modules/**', '.husky/**', ...getWorkspaceIgnores()],
  },
  {
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      'no-console': 'off',
      'prefer-const': 'warn',
      'no-var': 'error',
      eqeqeq: ['error', 'always'],
      curly: 'error',
    },
  },
];
