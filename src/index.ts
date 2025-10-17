/**
 * Adobe-ASE: A TypeScript library for reading and writing Adobe Swatch Exchange (.ase) files
 *
 * @packageDocumentation
 */

// Main functions
export { readAse } from './read.js';
export { writeAse } from './write.js';

// Type exports
export type {
  Color,
  ColorType,
  ColorModel,
  ColorInput,
  RGBColor,
  RGBColorInput,
  CMYKColor,
  CMYKColorInput,
  GrayColor,
  GrayColorInput,
  LABColor,
  LABColorInput,
  HEXColor,
  ColorEntry,
  ColorEntryInput,
  ColorGroup,
  ColorGroupInput,
  AseStructure,
  AseStructureInput,
} from './types.js';

// Utility functions (for advanced use cases)
export {
  rgbToHex,
  cmykToHex,
  hexToRgb,
  cmykToRgb,
  rgbToCmyk,
  toRgbColor,
  toHexColor,
  convertColorToModel,
} from './utils.js';
