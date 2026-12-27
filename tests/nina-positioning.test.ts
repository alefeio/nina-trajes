import assert from 'node:assert/strict';
import { test } from 'node:test';
import { publicFaqs, updateLegacyDress, updateLegacyCollections, hasLegacyServiceCopy } from '../src/utils/nina-positioning.ts';

test('rewrites old FAQ labels without suppressing current editorial content', () => {
  const result = publicFaqs([
    {id:'cmh10y05o0004k0045rtfb0q1', pergunta:'Atende Barcarena?', resposta:'Sim, delivery.'},
    {id:'current', pergunta:'Quais as opções?', resposta:'Vestidos para festas.'},
    {id:'obsolete', pergunta:'Entrega em domicílio?', resposta:'Delivery.'},
  ]);
  assert.equal(result.length,2);
  assert.equal(result[0].pergunta,'Onde a Nina Trajes atende?');
  assert.match(result[0].resposta,/Belém/);
  assert.equal(result[1].id,'current');
  assert.equal(result.some(f=>hasLegacyServiceCopy(f.pergunta)||hasLegacyServiceCopy(f.resposta)),false);
});

test('changes only obsolete service paragraphs, preserving all fashion details and identifiers', () => {
  const dress = {id:'abc', slug:'dress', fotos:[{id:'photo',url:'/original.jpg'}], description:{html:'<p>Vestido em cetim.</p><p>Disponível para aluguel em Belém e Barcarena, com entrega em domicílio para experimentação.</p>'}};
  const output=updateLegacyDress(dress);
  assert.equal(output.description.html,'<p>Vestido em cetim.</p><p>Consulte a disponibilidade para aluguel em Belém.</p>');
  assert.equal(output.id,dress.id);assert.equal(output.slug,dress.slug);assert.equal(output.fotos,dress.fotos);
  assert.deepEqual(updateLegacyDress(output),output);
  assert.deepEqual(updateLegacyCollections([{id:'collection',pacotes:[dress]}])[0].pacotes[0],output);
});
