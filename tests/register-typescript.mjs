// Node's type stripping does not resolve Next.js-style extensionless TS imports.
import {registerHooks} from 'node:module';
import {existsSync} from 'node:fs';
import {extname} from 'node:path';
registerHooks({resolve(specifier,context,nextResolve){
  if(specifier.startsWith('.')&&!extname(specifier)&&context.parentURL?.startsWith('file:')) {
    const candidate=new URL(specifier+'.ts',context.parentURL);
    if(existsSync(candidate))return nextResolve(candidate.href,context);
  }
  return nextResolve(specifier,context);
}});
