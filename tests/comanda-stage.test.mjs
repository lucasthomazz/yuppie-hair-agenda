import test from 'node:test';
import assert from 'node:assert/strict';
import {comandaStage} from '../lib/comanda-stage.mjs';

test('comanda começa na foto, sem inventar conclusão',()=>{
    assert.equal(comandaStage({}),'capture');
});
test('um formulário manual não é uma comanda conferida',()=>{
    assert.equal(comandaStage({hasDraft:true,review:false}),'capture');
});
test('conferência só aparece com os dados de uma comanda abertos',()=>{
    assert.equal(comandaStage({hasDraft:true,review:true}),'review');
    assert.equal(comandaStage({hasDraft:false,review:true}),'capture');
});
test('uma nova leitura prevalece sobre o sucesso da leitura anterior',()=>{
    assert.equal(comandaStage({reading:true,confirmed:true,review:true,hasDraft:true}),'capture');
});
test('dados extraídos ainda não significam agendamento salvo',()=>{
    assert.equal(comandaStage({hasDraft:true,review:true,confirmed:false}),'review');
});
test('o indicador de agendamento depende da confirmação efetiva',()=>{
    assert.equal(comandaStage({confirmed:true}),'booked');
    assert.equal(comandaStage({confirmed:true,hasDraft:true,review:true}),'review');
});
