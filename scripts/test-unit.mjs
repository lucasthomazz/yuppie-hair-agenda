import {readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const files=readdirSync(new URL('../tests/',import.meta.url)).filter(name=>name.endsWith('.test.mjs')).sort().map(name=>'tests/'+name);
const result=spawnSync(process.execPath,['--test',...files],{stdio:'inherit',windowsHide:true,cwd:new URL('../',import.meta.url)});
if(result.error)throw result.error;
process.exitCode=result.status??1;
