import test from 'node:test';
import assert from 'node:assert/strict';
import {waitForModalExit,releaseSheetGesture} from '../lib/modal-exit.mjs';

function clock(){let task=null,delay=null;return{schedule(fn,ms){task=fn;delay=ms;return 1;},cancel(){task=null;},fire(){const fn=task;task=null;fn?.();},get queued(){return task;},get delay(){return delay;}};}
test('pointerup seguido de perda de captura não reinicia a animação',()=>{
    const gesture={current:{id:1}};let snap=0;
    assert.equal(releaseSheetGesture(gesture,true,()=>snap++),true);
    assert.equal(releaseSheetGesture(gesture,true,()=>snap++),false);
    assert.equal(snap,1);assert.equal(gesture.current,null);
});
test('perder a captura durante saída não cancela a saída com outro movimento',()=>{
    const gesture={current:{id:1}};let snap=0;
    releaseSheetGesture(gesture,false,()=>snap++);
    assert.equal(snap,0);assert.equal(gesture.current,null);
});
test('animação interrompida libera o modal pelo prazo de segurança',()=>{
    const timer=clock();let released=0;
    waitForModalExit(new Promise(()=>{}),()=>released++,timer);
    assert.equal(timer.delay,320);assert.equal(released,0);
    timer.fire();assert.equal(released,1);
});
test('término e prazo concorrentes liberam o modal uma única vez',async()=>{
    const timer=clock();let released=0,resolve;
    waitForModalExit(new Promise(done=>{resolve=done;}),()=>released++,timer);
    const queued=timer.queued;
    resolve();await Promise.resolve();queued();assert.equal(released,1);
});
test('reabertura cancela a liberação antiga, mesmo se a animação terminar depois',async()=>{
    const timer=clock();let released=0,resolve;
    const cancel=waitForModalExit(new Promise(done=>{resolve=done;}),()=>released++,timer);
    const queued=timer.queued;
    cancel();resolve();await Promise.resolve();queued();assert.equal(released,0);
});
test('falha da animação também libera o modal',async()=>{
    const timer=clock();let released=0;
    waitForModalExit(Promise.reject(new Error('animation interrupted')),()=>released++,timer);
    await Promise.resolve();timer.fire();assert.equal(released,1);
});
