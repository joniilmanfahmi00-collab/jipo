import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/.svelte-kit/**',
      '**/.cloudflare/**',
      '**/build/**',
      '**/dist/**',
      '**/.netlify/**',
      '**/coverage/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...svelte.configs.recommended,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
  },
  {
    files: ['**/*.svelte'],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
      },
    },
    rules: {
      // HTML anggota selalu disanitasi di server sebelum dirender.
      'svelte/no-at-html-tags': 'warn',
      // Base path selalu '/'; href eksplisit lebih mudah dibaca. Aktifkan kembali
      // jika aplikasi mulai memakai base path atau typed routes.
      'svelte/no-navigation-without-resolve': 'off',
      // Key pada each block bersifat preferensi; tidak dibutuhkan MVP.
      'svelte/require-each-key': 'off',
    },
  },
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
);
