import test from 'node:test';import assert from 'node:assert/strict';import {consensusLine,combineReadings} from '../public/ocr-consensus.mjs';
test('nome é combinado entre leituras sem dicionário de nomes',()=>assert.equal(consensusLine(['LUCAS','Luc as','LVC as','LUCAS','Luc as']),'LUCAS'));
test('descrição é composta pelas palavras reconhecidas sem catálogo',()=>assert.equal(consensusLine(['CORTE DE CASELO','CORTE DE CAISELO','CATE DE CABELO','ANTE DE CABELO','CORTE DE CABELO']),'CORTE DE CABELO'));
test('valores precisam de concordância entre leituras',()=>assert.equal(consensusLine(['MR. 50. 00','R$ 50,00','MR. 58. 00']),'R$ 50,00'));
test('serviço personalizado é preservado palavra por palavra',()=>assert.equal(consensusLine(['PRESERVAR A FRANJA E MISTURAR DOIS TONS','PRESERVAR A FRANJA E MISTURAR DOIS TONS','PRESERVAR A FRAMJA E MISTURAR DOIS TONS']),'PRESERVAR A FRANJA E MISTURAR DOIS TONS'));
test('texto vazio não inventa campos',()=>assert.equal(combineReadings([]),''));
