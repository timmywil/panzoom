/**
 * Ensures panzoom can be loaded in node,
 * where there is no window.
 * This allows loading in SSR, but Panzoom
 * should still only be initialized on the front-end.
 */

const assert = require('assert')
const { execFileSync } = require('node:child_process')
const Panzoom = require('../dist/panzoom')

assert(Panzoom, 'Panzoom should load in Node.js environment')

execFileSync(
  process.execPath,
  [
    require.resolve('typescript/bin/tsc'),
    '--ignoreConfig',
    '--noEmit',
    '--module',
    'NodeNext',
    '--noUncheckedSideEffectImports',
    'dist/src/panzoom.d.ts'
  ],
  { stdio: 'inherit' }
)
