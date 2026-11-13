/**
 * TL-B Binary Decoder
 * Decodes raw TL-B serialized data into human-readable JSON
 * Supports TON cell serialization format
 */

import { Cell, beginCell, Address, toNano, Slice } from '@ton/core';

export interface TLDecodeResult {
  type: string;
  value: any;
  rawHex: string;
  bytesConsumed: number;
  children?: TLDecodeResult[];
}

/**
 * Decode TL-B base64/hex string to human-readable JSON
 */
export function tlDecodeBase64(
  base64Data: string,
  schemaTypes: Record<string, any> = {}
): { json: any; hex: string; decoded: TLDecodeResult[] } {
  try {
    // Decode base64 to bytes
    const bytes = base64ToBytes(base64Data);
    const hex = bytesToHex(bytes);

    // Parse as TON cell
    const cell = Cell.fromBoc(Buffer.from(bytes))[0];

    // Convert cell to JSON-like structure
    const decoded = parseCell(cell, schemaTypes);

    return {
      json: cellToJson(cell),
      hex,
      decoded,
    };
  } catch (error) {
    throw new Error(`TL-B decode failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Decode TL-B hex string
 */
export function tlDecodeHex(
  hexData: string,
  schemaTypes: Record<string, any> = {}
): { json: any; base64: string; decoded: TLDecodeResult[] } {
  try {
    const bytes = hexToBytes(hexData);
    const cell = Cell.fromBoc(Buffer.from(bytes))[0];

    const decoded = parseCell(cell, schemaTypes);

    return {
      json: cellToJson(cell),
      base64: bytesToBase64(bytes),
      decoded,
    };
  } catch (error) {
    throw new Error(`TL-B hex decode failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Parse a TON cell into readable structure
 */
function parseCell(cell: Cell, schemaTypes: Record<string, any>): TLDecodeResult[] {
  const results: TLDecodeResult[] = [];
  const bits = cell.bits;
  const refs = cell.refs;

  // Parse bits as potential TL-B type
  const bitLength = bits.length;

  // Try to interpret as known TON types
  const cellResult: TLDecodeResult = {
    type: 'cell',
    value: {
      bits: bitLength,
      refs: refs.length,
      data: bitsToHex(bits),
    },
    rawHex: cell.hash().toString('hex'),
    bytesConsumed: Math.ceil(bitLength / 8),
  };
  results.push(cellResult);

  // Parse references recursively
  refs.forEach((ref, idx) => {
    const refResults = parseCell(ref, schemaTypes);
    results.push(...refResults.map(r => ({
      ...r,
      type: `ref_${idx}_${r.type}`,
    })));
  });

  return results;
}

/**
 * Convert cell to JSON representation
 */
function cellToJson(cell: Cell): any {
  return {
    type: 'cell',
    bits: cell.bits.length,
    refs: cell.refs.length,
    hash: cell.hash().toString('hex'),
    data: (cell.bits as any).buffer.toString('hex'),
  };
}

/**
 * Encode JSON to TL-B base64 (encode)
 */
export function tlEncodeJson(
  jsonData: any
): string {
  try {
    // Build a simple cell from JSON
    let builder = beginCell();

    if (typeof jsonData === 'string') {
      builder = builder.storeBuffer(Buffer.from(jsonData, 'utf8'));
    } else if (typeof jsonData === 'number') {
      builder = builder.storeUint(jsonData, 32);
    } else if (jsonData.address) {
      builder = builder.storeAddress(Address.parse(jsonData.address));
    } else if (jsonData.amount) {
      builder = builder.storeCoins(toNano(jsonData.amount));
    }

    const cell = builder.endCell();
    const boc = cell.toBoc();
    return Buffer.from(boc).toString('base64');
  } catch (error) {
    throw new Error(`TL-B encode failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Utility: base64 to bytes
 */
function base64ToBytes(base64: string): Uint8Array {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

/**
 * Utility: bytes to base64
 */
function bytesToBase64(bytes: Uint8Array | Buffer): string {
  if (Buffer.isBuffer(bytes)) {
    return bytes.toString('base64');
  }
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Utility: bytes to hex
 */
function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Utility: hex to bytes
 */
function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
  }
  return bytes;
}

/**
 * Utility: bits to hex
 */
function bitsToHex(bits: any): string {
  if (bits && bits.buffer) {
    return bytesToHex(new Uint8Array(bits.buffer));
  }
  return String(bits);
}

/**
 * Parse TON address from raw bytes
 */
export function parseTonAddress(data: string): string | null {
  try {
    const bytes = hexToBytes(data);
    const cell = Cell.fromBoc(Buffer.from(bytes))[0];
    // Try to extract address from cell
    const slice = cell.beginParse();
    const addr = slice.loadAddress();
    return addr ? addr.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Parse TON amount from raw bytes
 */
export function parseTonAmount(data: string): string | null {
  try {
    const bytes = hexToBytes(data);
    const cell = Cell.fromBoc(Buffer.from(bytes))[0];
    const slice = cell.beginParse();
    const coins = slice.preloadCoins();
    return coins ? coins.toString() : null;
  } catch {
    return null;
  }
}

export { Cell, beginCell, Address, toNano, Slice };
