/**
 * Color type classification in Adobe Swatch Exchange format
 */
export type ColorType = 'global' | 'spot' | 'normal';

/**
 * Color model types
 */
export type ColorModel = 'RGB' | 'CMYK' | 'Gray' | 'LAB' | 'HEX';

/**
 * Base color interface with common properties
 */
interface BaseColor {
  type: ColorType;
}

/**
 * Base color interface for input (type is optional, defaults to 'normal')
 */
interface BaseColorInput {
  type?: ColorType;
}

/**
 * RGB color model (0-255 per channel)
 */
export interface RGBColor extends BaseColor {
  model: 'RGB';
  r: number;
  g: number;
  b: number;
  hex?: string;
}

/**
 * RGB color input (type optional)
 */
export interface RGBColorInput extends BaseColorInput {
  model: 'RGB';
  r: number;
  g: number;
  b: number;
  hex?: string;
}

/**
 * CMYK color model (0-100 per channel)
 */
export interface CMYKColor extends BaseColor {
  model: 'CMYK';
  c: number;
  m: number;
  y: number;
  k: number;
  hex?: string;
}

/**
 * CMYK color input (type optional)
 */
export interface CMYKColorInput extends BaseColorInput {
  model: 'CMYK';
  c: number;
  m: number;
  y: number;
  k: number;
  hex?: string;
}

/**
 * Grayscale color model (0-1 range)
 */
export interface GrayColor extends BaseColor {
  model: 'Gray';
  gray: number;
}

/**
 * Grayscale color input (type optional)
 */
export interface GrayColorInput extends BaseColorInput {
  model: 'Gray';
  gray: number;
}

/**
 * LAB color model
 */
export interface LABColor extends BaseColor {
  model: 'LAB';
  lightness: number;
  a: number;
  b: number;
}

/**
 * LAB color input (type optional)
 */
export interface LABColorInput extends BaseColorInput {
  model: 'LAB';
  lightness: number;
  a: number;
  b: number;
}

/**
 * HEX color model (for convenience)
 */
export interface HEXColor extends BaseColorInput {
  model: 'HEX';
  hex: string;
}

/**
 * Union type of all supported color models (with required type)
 */
export type Color = RGBColor | CMYKColor | GrayColor | LABColor;

/**
 * Union type of all color inputs (type is optional)
 */
export type ColorInput = RGBColorInput | CMYKColorInput | GrayColorInput | LABColorInput | HEXColor;

/**
 * Color entry in ASE file
 */
export interface ColorEntry {
  type: 'color';
  name: string;
  color: Color | HEXColor;
}

/**
 * Color entry input (for writing)
 */
export interface ColorEntryInput {
  type: 'color';
  name: string;
  color: ColorInput;
}

/**
 * Color group in ASE file
 */
export interface ColorGroup {
  type: 'group';
  name: string;
  entries: ColorEntry[];
}

/**
 * Color group input (for writing)
 */
export interface ColorGroupInput {
  type: 'group';
  name: string;
  entries: ColorEntryInput[];
}

/**
 * Internal group start marker (used during parsing)
 */
export interface GroupStart {
  type: 'group-start';
  name: string;
  entries: ColorEntry[];
}

/**
 * Internal group end marker (used during parsing)
 */
export interface GroupEnd {
  type: 'group-end';
}

/**
 * Top-level ASE structure (array of colors and groups)
 */
export type AseStructure = (ColorEntry | ColorGroup)[];

/**
 * Input structure for writing ASE files
 */
export type AseStructureInput = (ColorEntryInput | ColorGroupInput)[];

/**
 * Internal parsing structure (includes group markers)
 */
export type ParsedBlock = ColorEntry | GroupStart | GroupEnd;
