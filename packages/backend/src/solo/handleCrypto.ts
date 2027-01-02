/**
 * The three primitives a handle key needs (`sim/handleKey.ts`), with no Node:
 * what `#handle-crypto` answers for the room a solo page runs (#2515).
 *
 * The browser's own AES only answers through a promise, and a handle is minted
 * in the middle of the Echo pass, so the block is encrypted here. Nothing rests
 * on its secrecy: the key is in the same browser as the one player it would be
 * kept from. What matters is that it is the same AES, so one key mints the same
 * handles on a solo page as on the server, and one seed plays the same match.
 * `handleCipher.test.ts` holds it to Node's.
 */

/** One 16-byte block under one key: the first four bytes of it encrypted, big-endian. */
export type BlockCipher = (block: DataView) => number;

export function randomHex(bytes: number): string {
  const drawn = crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(drawn, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Only a match somebody named a seed for derives its key, and a room never names one. */
export const sha256Hex: (text: string) => string = () => {
  throw new Error('a solo room draws its handle key and derives none from a seed');
};

/** Doubling in AES's field, GF(2^8) under x^8 + x^4 + x^3 + x + 1. */
const double = (byte: number): number => ((byte << 1) ^ (byte & 0x80 ? 0x11b : 0)) & 0xff;

/**
 * The S-box, worked out rather than written out (FIPS 197 §5.1.1): each byte's
 * inverse in the field, then the affine map. `up` runs through every byte but
 * zero by multiplying by 3, and `down` is its inverse all the way.
 */
const SBOX = ((): Uint8Array => {
  const box = new Uint8Array(256);
  let up = 1;
  let down = 1;
  do {
    up ^= double(up);
    down ^= down << 1;
    down ^= down << 2;
    down ^= down << 4;
    down &= 0xff;
    if (down & 0x80) down ^= 0x09;
    const spread = down ^ (down << 1) ^ (down << 2) ^ (down << 3) ^ (down << 4);
    box[up] = (spread ^ (spread >> 8) ^ 0x63) & 0xff;
  } while (up !== 1);
  box[0] = 0x63;
  return box;
})();

/** A word's bytes moved `bits` to the right, those that fall off coming back round. */
const turn = (word: number, bits: number): number => (word >>> bits) | (word << (32 - bits));

/**
 * What one byte does to its column in a round: through the S-box, then by
 * MixColumns' first column, 2 1 1 3. A byte from a row further down does the
 * same, turned that many bytes.
 */
const COLUMN = Uint32Array.from(SBOX, (byte) => {
  const twice = double(byte);
  return (twice << 24) | (byte << 16) | (byte << 8) | (twice ^ byte);
});

const ROUNDS = 10;

/** The eleven round keys of a 128-bit key, as 44 words end to end (FIPS 197 §5.2). */
function expandKey(keyHex: string): Uint32Array {
  const words = new Uint32Array(4 * (ROUNDS + 1));
  let constant = 1;
  for (let i = 0; i < words.length; i++) {
    if (i < 4) {
      words[i] = parseInt(keyHex.slice(8 * i, 8 * i + 8), 16);
      continue;
    }
    let word = words[i - 1]!;
    if (i % 4 === 0) {
      word = turn(word, 24);
      word =
        (SBOX[word >>> 24]! << 24) |
        (SBOX[(word >>> 16) & 0xff]! << 16) |
        (SBOX[(word >>> 8) & 0xff]! << 8) |
        SBOX[word & 0xff]!;
      word ^= constant << 24;
      constant = double(constant);
    }
    words[i] = words[i - 4]! ^ word;
  }
  return words;
}

/** AES-128 under `keyHex`, a block at a time (FIPS 197 §5.1). */
export function blockCipher(keyHex: string): BlockCipher {
  const keys = expandKey(keyHex);
  return (block) => {
    let a = block.getUint32(0) ^ keys[0]!;
    let b = block.getUint32(4) ^ keys[1]!;
    let c = block.getUint32(8) ^ keys[2]!;
    let d = block.getUint32(12) ^ keys[3]!;
    // ShiftRows is in which column each byte is taken from.
    const mixed = (top: number, second: number, third: number, last: number): number =>
      COLUMN[top >>> 24]! ^
      turn(COLUMN[(second >>> 16) & 0xff]!, 8) ^
      turn(COLUMN[(third >>> 8) & 0xff]!, 16) ^
      turn(COLUMN[last & 0xff]!, 24);
    for (let at = 4; at < 4 * ROUNDS; at += 4) {
      const [w, x, y, z] = [a, b, c, d];
      a = mixed(w, x, y, z) ^ keys[at]!;
      b = mixed(x, y, z, w) ^ keys[at + 1]!;
      c = mixed(y, z, w, x) ^ keys[at + 2]!;
      d = mixed(z, w, x, y) ^ keys[at + 3]!;
    }
    // The last round mixes nothing, and only its first column is asked for.
    const first =
      (SBOX[a >>> 24]! << 24) |
      (SBOX[(b >>> 16) & 0xff]! << 16) |
      (SBOX[(c >>> 8) & 0xff]! << 8) |
      SBOX[d & 0xff]!;
    return (first ^ keys[4 * ROUNDS]!) >>> 0;
  };
}
