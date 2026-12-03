import * as v8 from './v8/index.js';
import * as inline4 from './inline4/index.js';
import * as rotary from './rotary/index.js';
import * as inline6 from './inline6/index.js';
import * as v6 from './v6/index.js';
import * as v10 from './v10/index.js';
import * as v12 from './v12/index.js';
import * as flat6 from './flat6/index.js';
import * as flat4 from './flat4/index.js';
import * as vr6 from './vr6/index.js';
import * as inline5 from './inline5/index.js';
import * as vtwin from './vtwin/index.js';
import * as radial9 from './radial9/index.js';

/** Registered engines, in main-menu order. Each module exports `meta` and `create`. */
export const ENGINES = [
  v8, inline4, rotary, inline6, v6, v10, v12, flat6, flat4, vr6, inline5, vtwin, radial9,
];

export function getEngineModule(id) {
  return ENGINES.find((e) => e.meta.id === id) ?? null;
}

export const DEFAULT_ENGINE_ID = 'v8';
