import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';

test('lint compatibility preserves callable matching, classes, defaults and real plugin rules',()=>{
 const script = `
 const assert=require('node:assert/strict');
 const mm=require('minimatch');
 assert.equal(typeof mm,'function');
 assert.equal(mm('src/app/page.tsx','src/**/*.tsx'),true);
 assert.equal(mm('src/.private.ts','src/*.ts'),false);
 assert.equal(mm('src/.private.ts','src/*.ts',{dot:true}),true);
 assert.equal(new mm.Minimatch('*.tsx').match('page.tsx'),true);
 assert.equal(mm.defaults({nocase:true})('PAGE.TSX','*.tsx'),true);
 assert.equal(mm.defaults({nocase:true}).defaults({dot:true})('.PAGE.TSX','*.tsx'),true);
 const {ESLint}=require('eslint');
 const react=require('eslint-plugin-react');
 (async()=>{
  const lint=new ESLint({overrideConfigFile:true,overrideConfig:[{files:['**/*.jsx'],languageOptions:{parserOptions:{ecmaFeatures:{jsx:true}}},plugins:{react},rules:{'react/no-danger':['error',{customComponentNames:['Danger*']}]}}]});
  const [result]=await lint.lintText('const element = <DangerBox dangerouslySetInnerHTML={{__html: "x"}} />;',{filePath:'test.jsx'});
  assert.ok(result.messages.some(row=>row.ruleId==='react/no-danger'));
 })().catch(error=>{console.error(error);process.exitCode=1;});
 `;
 const result=spawnSync(process.execPath,['--require','./tools/minimatch-compat/register.cjs','-e',script],{encoding:'utf8'});
 assert.equal(result.status,0,result.stdout+result.stderr);
});
