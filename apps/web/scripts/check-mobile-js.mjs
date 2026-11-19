// Lightweight syntax verification for shared Expo/React Native JavaScript.
// A Metro/EAS build is still required before releasing an APK/IPA.
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';

const files=['App.js','BrandLogo.js','FirstVisitIntro.js','OnboardingPhotos.js'];
for(const name of files){
 const url=new URL('../../mobile/'+name,import.meta.url);
 const source=await readFile(fileURLToPath(url),'utf8');
 const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);
 const failures=ast.parseDiagnostics;
 if(failures.length){
  for(const issue of failures){
   const at=ast.getLineAndCharacterOfPosition(issue.start??0);
   console.error(`${name}:${at.line+1}:${at.character+1}: ${ts.flattenDiagnosticMessageText(issue.messageText,' ')}`);
  }
  process.exitCode=1;
 }else console.log('PASS mobile JSX syntax:',name);
}
