/**
 * ASE file writing functionality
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
import { utf16ToBuffer, toRgbColor } from './utils.js';
import type {
  AseStructureInput,
  ColorEntryInput,
  ColorGroupInput,
  Color,
  ColorInput,
} from './types.js';

/**
 * Writes an ASE (Adobe Swatch Exchange) file to a buffer
 * @param structure - Structure containing colors and groups to write
 * @returns Buffer containing the ASE file data
 */
export function writeAse(structure: AseStructureInput): Buffer {
  const blocks: Buffer[] = [];
  let blockCount = 0;

  // Convert structure to blocks
  for (const item of structure) {
    if (item.type === 'color') {
      blocks.push(writeColorBlock(item));
      blockCount++;
    } else if (item.type === 'group') {
      blocks.push(writeGroupStartBlock(item));
      blockCount++;

      // Add each color entry in the group
      for (const entry of item.entries) {
        blocks.push(writeColorBlock(entry));
        blockCount++;
      }

      blocks.push(writeGroupEndBlock());
      blockCount++;
    }
  }

  // Calculate total size
  const headerSize = 12;
  const bodySize = blocks.reduce((sum, block) => sum + block.length, 0);
  const totalSize = headerSize + bodySize;

  // Create header buffer
  const header = Buffer.alloc(headerSize);
  header.writeUInt32BE(ASE_SIGNATURE, 0); // Signature
  header.writeUInt16BE(ASE_VERSION_MAJOR, 4); // Major version
  header.writeUInt16BE(ASE_VERSION_MINOR, 6); // Minor version
  header.writeUInt32BE(blockCount, 8); // Number of blocks

  // Combine header and blocks
  return Buffer.concat([header, ...blocks], totalSize);
}

/**
 * Writes a color block to a buffer
 * @param entry - Color entry to write
 * @returns Buffer containing the color block
 */
function writeColorBlock(entry: ColorEntryInput): Buffer {
  const nameBuffer = utf16ToBuffer(entry.name);
  const colorBuffer = writeColor(entry.color);

  const blockLength = 2 + nameBuffer.length + colorBuffer.length;
  const buffer = Buffer.alloc(6 + blockLength);

  buffer.writeUInt16BE(ASE_BLOCK_TYPE_COLOR, 0);
  buffer.writeUInt32BE(blockLength, 2);
  buffer.writeUInt16BE(entry.name.length + 1, 6); // +1 for null terminator

  nameBuffer.copy(buffer, 8);
  colorBuffer.copy(buffer, 8 + nameBuffer.length);

  return buffer;
}

/**
 * Writes a group start block to a buffer
 * @param group - Group to write
 * @returns Buffer containing the group start block
 */
function writeGroupStartBlock(group: ColorGroupInput): Buffer {
  const nameBuffer = utf16ToBuffer(group.name);
  const blockLength = 2 + nameBuffer.length;
  const buffer = Buffer.alloc(6 + blockLength);

  buffer.writeUInt16BE(ASE_BLOCK_TYPE_GROUP_START, 0);
  buffer.writeUInt32BE(blockLength, 2);
  buffer.writeUInt16BE(group.name.length + 1, 6); // +1 for null terminator

  nameBuffer.copy(buffer, 8);

  return buffer;
}

/**
 * Writes a group end block to a buffer
 * @returns Buffer containing the group end block
 */
function writeGroupEndBlock(): Buffer {
  const buffer = Buffer.alloc(6);

  buffer.writeUInt16BE(ASE_BLOCK_TYPE_GROUP_END, 0);
  buffer.writeUInt32BE(0, 2); // Group end has no payload

  return buffer;
}

/**
 * Writes color data to a buffer
 * @param color - Color object to write
 * @returns Buffer containing the color data
 */
function writeColor(colorInput: ColorInput): Buffer {
  // Convert HEX colors to RGB for writing
  let color: Color;
  if (colorInput.model === 'HEX') {
    color = toRgbColor(colorInput, 'normal');
  } else {
    // Ensure type is set (default to 'normal')
    const type = colorInput.type ?? 'normal';
    color = { ...colorInput, type } as Color;
  }

  const colorTypeIndex = ASE_COLOR_TYPES.indexOf(color.type);

  switch (color.model) {
    case 'RGB': {
      const buffer = Buffer.alloc(18);
      buffer.write('RGB ', 0, 4, 'utf8');
      buffer.writeFloatBE(color.r / 255, 4);
      buffer.writeFloatBE(color.g / 255, 8);
      buffer.writeFloatBE(color.b / 255, 12);
      buffer.writeUInt16BE(colorTypeIndex, 16);
      return buffer;
    }
    case 'CMYK': {
      const buffer = Buffer.alloc(22);
      buffer.write('CMYK', 0, 4, 'utf8');
      buffer.writeFloatBE(color.c / 100, 4);
      buffer.writeFloatBE(color.m / 100, 8);
      buffer.writeFloatBE(color.y / 100, 12);
      buffer.writeFloatBE(color.k / 100, 16);
      buffer.writeUInt16BE(colorTypeIndex, 20);
      return buffer;
    }
    case 'Gray': {
      const buffer = Buffer.alloc(10);
      buffer.write('Gray', 0, 4, 'utf8');
      buffer.writeFloatBE(color.gray, 4);
      buffer.writeUInt16BE(colorTypeIndex, 8);
      return buffer;
    }
    case 'LAB': {
      const buffer = Buffer.alloc(18);
      buffer.write('LAB ', 0, 4, 'utf8');
      buffer.writeFloatBE(color.lightness, 4);
      buffer.writeFloatBE(color.a, 8);
      buffer.writeFloatBE(color.b, 12);
      buffer.writeUInt16BE(colorTypeIndex, 16);
      return buffer;
    }
    default:
      throw new Error(`Unsupported color model: ${(color as any).model}`);
  }
}
