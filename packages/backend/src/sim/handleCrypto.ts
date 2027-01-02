/**
 * The three primitives a handle key needs (`handleKey.ts`), from Node.
 *
 * `#handle-crypto` in this package's `imports` answers with this file, or with
 * `solo/handleCrypto.ts` for the room a solo page runs in its browser (#2515).
 */
import { createCipheriv, createHash, randomBytes } from 'node:crypto';

/** One 16-byte block under one key: the first four bytes of it encrypted, big-endian. */
export type BlockCipher = (block: DataView) => number;

export function randomHex(bytes: number): string {
  return randomBytes(bytes).toString('hex');
}

export function sha256Hex(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

/** AES-128 under `keyHex`, a block at a time. */
export function blockCipher(keyHex: string): BlockCipher {
  // ECB over single blocks, each a distinct input: the mode's weakness is
  // equal blocks encrypting equal, and no two blocks here are equal.
  const cipher = createCipheriv('aes-128-ecb', Buffer.from(keyHex, 'hex'), null);
  cipher.setAutoPadding(false);
  return (block) => cipher.update(block).readUInt32BE(0);
}
