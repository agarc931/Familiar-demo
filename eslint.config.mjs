import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  {
    rules: {
      // A performance hint, not a bug finder. The data hooks load on mount and
      // show a spinner, which this rule rejects.
      'react-hooks/set-state-in-effect': 'off',
      // The card scans are small files served from public/tarot.
      '@next/next/no-img-element': 'off',
    },
  },
  globalIgnores(['.next/**', 'next-env.d.ts', 'evals/results/**']),
])
