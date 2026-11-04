# Development security follow-up — 4 November 2026

Supersedes the earlier partial remediation in this file.

- All `minimatch` dependency paths now use upstream patched `11.0.4`; legacy v3 removed. npm audit reports zero vulnerabilities across production and development dependencies.
- ESLint 9/plugins expect a callable CommonJS export. `npm run lint` now preloads `tools/minimatch-compat/register.cjs`, which adapts only `require('minimatch')` exports inside that lint process. All matching remains upstream v11; rules are not disabled and third-party installed files are not edited.
- Full release-checkout lint passed with 14 existing unused-variable warnings; TypeScript passed. Regression test exercises callable matching, dotfile behavior, classes/defaults and an actual React security lint rule.
- Use `npm run lint` for linting; direct unwrapped ESLint invocations may encounter legacy-plugin API incompatibility. Patched matcher requires Node 20 or >=22. Remove the adapter when upstream plugins adopt the modern API.
- Esports database fixture loads real Article Room migrations and a verified test account. Both permission tests pass. This tests access control in a temporary database, not tournament gameplay or results accuracy.
- Development-only changes are local; no production deployment performed for this follow-up.
