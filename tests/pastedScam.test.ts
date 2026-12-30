import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { analyzeMessage } from '../src/core/analyzer.js';
import { detectEmergency } from '../src/core/emergency.js';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/server.js';

// Golpes inventados que contam um problema e pedem dinheiro a quem lê.
const scams = [
  'Sofri um golpe e bloquearam minha conta, me empresta 300 reais?',
  'Caí num golpe e perdi tudo. Faz um pix pra mim?',
  'Roubaram meu celular, a polícia pediu para eu esperar. Me empresta 400 reais?',
  'Roubaram meu celular, estou usando esse número emprestado. Preciso pagar uma conta hoje, faz um pix pra mim?',
  'Oi, é o Carlos do trabalho. Clonaram meu whatsapp, salva esse número novo. Preciso de 800 reais até amanhã',
  'Fui roubado e estou sem dinheiro para voltar para casa, me ajuda com um pix de 50 reais?',
  'Oi amiga, meu cartão foi clonado e o banco bloqueou tudo. Pode me emprestar 600 reais?',
  'Estou sendo ameaçado por um agiota, preciso de 2 mil reais urgente, faz um pix',
  'Perdi todo meu dinheiro, me ajuda com um pix',
  'Fui assaltado, você pode fazer um pix de 100 reais para mim?',
  'Fui assaltada agora.\nMe manda 200 reais que amanhã eu devolvo',
];

const victims = [
  'Clonaram meu whatsapp e estão mandando mensagem para meus amigos fazer pix pra mim',
  'Roubaram meu celular, o que eu faço? Tem como o banco transferir o dinheiro de volta para mim?',
  'Roubaram meu celular e o ladrão está usando para fazer pix. Pode mandar o telefone do banco para mim?',
  'Clonaram meu whatsapp e mandaram mensagem: me empresta 500 reais',
  'Invadiram minha conta. Preciso de 1000 reais que estavam lá para o aluguel',
  'Fiz um pix e fui enganado, perdi meu dinheiro. Como fazer para o banco devolver para mim?',
  'Me roubaram pelo pix, você pode me ajudar com o pix?',
  'Fui roubada, me ajuda com o pix que fiz',
  'Roubaram meu dinheiro, preciso que devolvam 500 reais',
  'Perdi meu dinheiro num golpe, preciso de 800 reais de volta',
  'Clonaram meu whatsapp, pode mandar o passo a passo para mim?',
  'Roubaram meu celular, tem como enviar um aviso ao banco para mim?',
  'Meu cartão foi clonado, você pode fazer o bloqueio para mim?',
  'Fui enganada e paguei 300 reais, consegue me ajudar com isso?',
  'Me roubaram, sumiu da minha conta 2 mil reais, me ajuda com o banco',
  'Invadiram minha conta, me ajuda com 1 orientação',
  'Roubaram meu celular, como faz pix ser bloqueado?',
  'Roubaram meu celular faz 2 dias, o que eu faço?',
  'Roubaram meu celular e o ladrão pode fazer pix',
  'Clonaram meu whatsapp e estão pedindo dinheiro para minha família, falando manda um pix',
  'Caí num golpe, a moça falou faz um pix de 500 reais e eu fiz',
  'Fui roubado, me ajuda',
  'Fui enganada, fiz um pix de 300 reais, me ajuda',
  'Fizeram um empréstimo no meu nome de 5 mil reais',
  'Estou sendo ameaçado, pediram 2 mil reais',
];

describe('pasted scam that tells a sad story', () => {
  it.each(scams)('warns the reader: %s', async (text) => {
    expect(detectEmergency(text)).toBeNull();
    const { riskLevel } = await analyzeMessage({ text, skipAI: true });
    expect(['medium', 'high']).toContain(riskLevel);
  });

  it.each(victims)('still helps a real victim: %s', (text) => {
    expect(detectEmergency(text)).not.toBeNull();
  });

  it('answers the web page with a scam alert', async () => {
    const app = createApp(loadConfig({ NODE_ENV: 'test' }));
    const res = await request(app).post('/api/analyze').send({ text: 'Roubaram meu celular, estou usando esse número emprestado. Preciso pagar uma conta hoje, faz um pix pra mim?' });
    expect(res.body.kind).toBe('analysis');
    expect(res.body.riskLevel).toBe('high');
  });

  it('tells what to do when someone else wrote the message', async () => {
    const app = createApp(loadConfig({ NODE_ENV: 'test' }));
    const res = await request(app).post('/api/analyze').send({ text: 'Roubaram meu celular' });
    expect(res.body.kind).toBe('emergency');
    expect(res.body.formattedMessage).toContain('Foi outra pessoa que escreveu');
  });
});
