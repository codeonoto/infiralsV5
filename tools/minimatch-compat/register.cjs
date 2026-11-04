// ESLint 9 and its plugins require the legacy callable CommonJS interface.
// Preload only for lint: preserve the patched matcher and adapt its exports.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const Module = require('node:module');
const originalLoad = Module._load;
const adapted = new WeakMap();
function callable(matcher) {
  const fn = (value, pattern, options) => matcher(value, pattern, options);
  Object.assign(fn, matcher);
  fn.defaults = options => callable(matcher.defaults(options));
  return fn;
}
Module._load = function (request, parent, isMain) {
  const value = originalLoad.call(this, request, parent, isMain);
  if (request !== 'minimatch' || typeof value === 'function') return value;
  if (!adapted.has(value)) adapted.set(value, Object.assign(callable(value.minimatch), value, {defaults: options => callable(value.minimatch.defaults(options))}));
  return adapted.get(value);
};
