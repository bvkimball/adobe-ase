/**
 * ASE file reading functionality
 */

import {
  ASE_SIGNATURE,
  ASE_VERSION_MAJOR,
  ASE_VERSION_MINOR,
  ASE_BLOCK_TYPE_COLOR,
  ASE_BLOCK_TYPE_GROUP_START,
  ASE_BLOCK_TYPE_GROUP_END,
  ASE_COLOR_TYPES,
} from './constants.js';
import { assert, bufferToUTF16, rgbToHex, cmykToHex, convertColorToModel } from './utils.js';
import type {
  AseStructure,
  ParsedBlock,
  Color,
  ColorEntry,
  GroupStart,
  ColorGroup,
  ColorModel,
  HEXColor,
} from './types.js';

/**
 * Reads and parses an ASE (Adobe Swatch Exchange) file from a buffer
 * @param buffer - Buffer containing ASE file data
 * @param options - Optional configuration
 * @param options.normalizeToModel - Normalize all colors to this model (default: 'HEX')
 * @returns Parsed structure containing colors and groups
 * @throws {TypeError} If buffer is not a valid Buffer instance
 * @throws {Error} If file signature or version is invalid
 */
export function readAse(
  buffer: Buffer,
  options: { normalizeToModel?: ColorModel } = {}
): AseStructure {
  assert(Buffer.isBuffer(buffer), 'The argument is not an instance of Buffer', TypeError);
  assert(buffer.readUInt32BE(0) === ASE_SIGNATURE, 'Invalid file signature: ASEF header expected');
  assert(buffer.readUInt16BE(4) === ASE_VERSION_MAJOR, 'Only version 1.0 of the ASE format is supported');
  assert(buffer.readUInt16BE(6) === ASE_VERSION_MINOR, 'Only version 1.0 of the ASE format is supported');

  const { normalizeToModel = 'HEX' } = options;

  const parsed = readBlocks(buffer, 12).reduce(reduceGroups, [] as (ColorEntry | ColorGroup | GroupStart)[]) as AseStructure;

  // Normalize colors if requested
  if (normalizeToModel) {
    return normalizeColors(parsed, normalizeToModel);
  }

  return parsed;
}

/**
 * Reads all blocks from a buffer starting at the given offset
 * @param buffer - Buffer to read from
 * @param offset - Starting position in buffer (after header)
 * @returns Array of parsed blocks
 */
function readBlocks(buffer: Buffer, offset: number): ParsedBlock[] {
  const result: ParsedBlock[] = [];

  // Number of blocks is stored at offset 8
  let length = buffer.readUInt32BE(8);
  let readOffset = offset;

  while (length--) {
    readOffset += readBlock(buffer, readOffset, result);
  }

  return result;
}

/**
 * Reads a single block from the buffer
 * @param buffer - Buffer to read from
 * @param offset - Current position in buffer
 * @param result - Array to append parsed block to
 * @returns Number of bytes consumed
 */
function readBlock(buffer: Buffer, offset: number, result: ParsedBlock[]): number {
  const type = buffer.readUInt16BE(offset);
  const blockLength = buffer.readUInt32BE(offset + 2);

  switch (type) {
    case ASE_BLOCK_TYPE_COLOR:
      result.push(readColorEntry(buffer, offset + 6));
      break;
    case ASE_BLOCK_TYPE_GROUP_START:
      result.push(readGroupStart(buffer, offset + 6));
      break;
    case ASE_BLOCK_TYPE_GROUP_END:
      result.push({
        type: 'group-end',
      });
      break;
    default:
      throw new Error(`Unsupported type ${type.toString(16)} at offset ${offset}`);
  }

  return 6 + blockLength;
}

/**
 * Reads a group start marker from the buffer
 * @param buffer - Buffer to read from
 * @param offset - Current position in buffer
 * @returns Group start object
 */
function readGroupStart(buffer: Buffer, offset: number): GroupStart {
  const nameLength = buffer.readUInt16BE(offset);

  return {
    type: 'group-start',
    name: bufferToUTF16(buffer, offset + 2, nameLength).trim(),
    entries: [],
  };
}

/**
 * Reads a color entry from the buffer
 * @param buffer - Buffer to read from
 * @param offset - Current position in buffer
 * @returns Color entry object
 */
function readColorEntry(buffer: Buffer, offset: number): ColorEntry {
  const nameLength = buffer.readUInt16BE(offset);

  return {
    type: 'color',
    name: bufferToUTF16(buffer, offset + 2, nameLength).trim(),
    color: readColor(buffer, offset + 2 + nameLength * 2),
  };
}

/**
 * Reads color data from the buffer
 * @param buffer - Buffer to read from
 * @param offset - Current position in buffer
 * @returns Color object with model-specific properties
 */
function readColor(buffer: Buffer, offset: number): Color {
  const model = buffer.toString('utf8', offset, offset + 4).trim();

  switch (model) {
    case 'RGB':
      return {
        model: 'RGB',
        r: Math.round(buffer.readFloatBE(offset + 4) * 255),
        g: Math.round(buffer.readFloatBE(offset + 8) * 255),
        b: Math.round(buffer.readFloatBE(offset + 12) * 255),
        type: ASE_COLOR_TYPES[buffer.readUInt16BE(offset + 16)],
      };
    case 'CMYK':
      return {
        model: 'CMYK',
        c: Math.round(buffer.readFloatBE(offset + 4) * 100),
        m: Math.round(buffer.readFloatBE(offset + 8) * 100),
        y: Math.round(buffer.readFloatBE(offset + 12) * 100),
        k: Math.round(buffer.readFloatBE(offset + 16) * 100),
        type: ASE_COLOR_TYPES[buffer.readUInt16BE(offset + 20)],
      };
    case 'Gray':
      return {
        model: 'Gray',
        gray: buffer.readFloatBE(offset + 4),
        type: ASE_COLOR_TYPES[buffer.readUInt16BE(offset + 8)],
      };
    case 'LAB':
      return {
        model: 'LAB',
        lightness: buffer.readFloatBE(offset + 4),
        a: buffer.readFloatBE(offset + 8),
        b: buffer.readFloatBE(offset + 12),
        type: ASE_COLOR_TYPES[buffer.readUInt16BE(offset + 16)],
      };
    default:
      throw new Error(`Unsupported color model: ${model} at offset ${offset}`);
  }
}

/**
 * Reduces parsed blocks into a structured format with groups
 * @param accumulated - Accumulated result array
 * @param item - Current block being processed
 * @returns Updated accumulated array
 */
function reduceGroups(accumulated: (ColorEntry | ColorGroup | GroupStart)[], item: ParsedBlock): AseStructure {
  const last = accumulated[accumulated.length - 1];

  if (last && 'type' in last && last.type === 'group-start') {
    if (item.type === 'group-end') {
      // Convert group-start to group when we hit the end marker
      (last as any).type = 'group';
    } else if (item.type === 'color') {
      // Add hex color for RGB and CMYK colors
      if (item.color.model === 'RGB') {
        item.color.hex = rgbToHex(item.color);
      } else if (item.color.model === 'CMYK') {
        item.color.hex = cmykToHex(item.color);
      }

      (last as GroupStart).entries.push(item);
    }
  } else if (item.type === 'group-start') {
    accumulated.push(item);
  } else if (item.type === 'color') {
    // Add hex color for top-level RGB and CMYK colors
    if (item.color.model === 'RGB') {
      item.color.hex = rgbToHex(item.color);
    } else if (item.color.model === 'CMYK') {
      item.color.hex = cmykToHex(item.color);
    }

    accumulated.push(item);
  }

  return accumulated as AseStructure;
}

/**
 * Normalizes all colors in the structure to the specified model
 * @param structure - ASE structure to normalize
 * @param targetModel - Target color model
 * @returns Normalized structure
 */
function normalizeColors(structure: AseStructure, targetModel: ColorModel): AseStructure {
  return structure.map((item) => {
    if (item.type === 'color') {
      const convertedColor = convertColorToModel(item.color, targetModel, item.color.type);
      return {
        ...item,
        color: convertedColor as Color | HEXColor,
      } as ColorEntry;
    } else if (item.type === 'group') {
      return {
        ...item,
        entries: item.entries.map((entry) => {
          const convertedColor = convertColorToModel(entry.color, targetModel, entry.color.type);
          return {
            ...entry,
            color: convertedColor as Color | HEXColor,
          } as ColorEntry;
        }),
      } as ColorGroup;
    }
    return item;
  });
}
