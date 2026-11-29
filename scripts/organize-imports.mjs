import ts from 'typescript';
import fs from 'node:fs';
const config=ts.readConfigFile('tsconfig.json',ts.sys.readFile);
const parsed=ts.parseJsonConfigFileContent(config.config,ts.sys,process.cwd());
const files=parsed.fileNames;
const host={getScriptFileNames:()=>files,getScriptVersion:()=> '0',getScriptSnapshot:f=>fs.existsSync(f)?ts.ScriptSnapshot.fromString(fs.readFileSync(f,'utf8')):undefined,getCurrentDirectory:()=>process.cwd(),getCompilationSettings:()=>parsed.options,getDefaultLibFileName:o=>ts.getDefaultLibFilePath(o),fileExists:ts.sys.fileExists,readFile:ts.sys.readFile,readDirectory:ts.sys.readDirectory};
const service=ts.createLanguageService(host);
for(const f of files){const edits=service.organizeImports({type:'file',fileName:f},{},{});for(const edit of edits){let content=fs.readFileSync(edit.fileName,'utf8');for(const change of [...edit.textChanges].sort((a,b)=>b.span.start-a.span.start))content=content.slice(0,change.span.start)+change.newText+content.slice(change.span.start+change.span.length);fs.writeFileSync(edit.fileName,content)}}
