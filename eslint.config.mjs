// إعداد ESLint بصيغة flat config (يلزم من الإصدار 9). بلا اعتماديات إضافية:
// يركّز على الأخطاء الحقيقية: متغيرات غير معرّفة، استيرادات مفقودة، ومنطق مكرر/لا يمكن الوصول إليه.
export default [
  {
    ignores: ['apk/**', 'archive/**', 'dist/**', 'release/**', 'node_modules/**', '.opencode/**'],
  },
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        window: 'readonly',
        document: 'readonly',
        localStorage: 'readonly',
        navigator: 'readonly',
        location: 'readonly',
        history: 'readonly',
        fetch: 'readonly',
        Blob: 'readonly',
        URL: 'readonly',
        CustomEvent: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        queueMicrotask: 'readonly',
        setImmediate: 'readonly',
        console: 'readonly',
        require: 'readonly',
        module: 'readonly',
        __dirname: 'readonly',
        process: 'readonly',
        structuredClone: 'readonly',
        Intl: 'readonly',
      },
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['warn', { args: 'none' }],
      'no-redeclare': 'error',
      'no-dupe-keys': 'error',
      'no-unreachable': 'error',
      'no-self-assign': 'error',
    },
  },
];
