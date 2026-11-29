import test from 'node:test';
import assert from 'node:assert/strict';
import { positionPanel } from '../lib/floating-panel.mjs';
test('painel cabe no celular e alinha sem sair pelas laterais',()=>{
 const p=positionPanel({left:200,top:80,width:100,height:44},360,220,{left:0,top:0,width:320,height:640});
 assert.equal(p.width,296);assert.equal(p.left,12);assert.equal(p.top,132);
});
test('painel abre acima quando não há espaço embaixo',()=>{
 const p=positionPanel({left:20,top:550,width:260,height:44},260,200,{left:0,top:0,width:390,height:640});
 assert.equal(p.side,'top');assert.equal(p.top,342);assert.ok(p.top+p.maxHeight<=542);
});
test('teclado e viewport deslocado limitam altura e posição',()=>{
 const viewport={left:0,top:100,width:390,height:300};
 const p=positionPanel({left:20,top:220,width:340,height:46},360,600,viewport);
 assert.ok(p.top>=112);assert.ok(p.top+p.maxHeight<=388);assert.ok(p.left+p.width<=378);
});
