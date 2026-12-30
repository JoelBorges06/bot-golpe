function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function buildValidPix(merchantName: string, city: string, amount: string, txId = 'TAXA01', encoding: 'latin1' | 'utf8' = 'latin1'): string {
  const tlv = (id: string, value: string) => `${id}${String(Buffer.byteLength(value, encoding)).padStart(2, '0')}${value}`;
  const gui = tlv('00', 'BR.GOV.BCB.PIX');
  const key = tlv('01', '550e8400-e29b-41d4-a716-446655440000');
  const base =
    tlv('00', '01') +
    tlv('26', gui + key) +
    tlv('52', '0000') +
    tlv('53', '986') +
    tlv('54', amount) +
    tlv('58', 'BR') +
    tlv('59', merchantName) +
    tlv('60', city) +
    tlv('62', tlv('05', txId)) +
    '6304';
  return base + crc16Ccitt(Buffer.from(base, encoding).toString('latin1'));
}
