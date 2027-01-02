import { createDecipheriv } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function readCard(key, file) {
  const data = await readFile(join(process.cwd(), 'protected', 'otvet', file + '.bin'));
  const aes = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12));
  aes.setAAD(Buffer.from('otvet/' + file));
  aes.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([aes.update(data.subarray(28)), aes.final()]);
}
