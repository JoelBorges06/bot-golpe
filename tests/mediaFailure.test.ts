import { expect, it } from 'vitest';
import { handleIncomingMessage } from '../src/bot/messageHandler.js';

const photo = (text?: string) =>
  handleIncomingMessage({
    provider: 'meta', messageId: '1', from: '1', rawType: 'image', text,
    downloadImage: async () => { throw new Error('expired'); },
  });

it('asks for the photo again when it could not be downloaded', async () => {
  expect((await photo()).replyText).toContain('Não consegui abrir a foto');
});

it('does not reassure based only on the caption', async () => {
  const { analysis } = await photo('Olha o que recebi');
  expect(analysis).toMatchObject({ riskLevel: 'unknown', incomplete: true });
});
