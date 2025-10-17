/**
 * Utility functions for color conversion and string handling
 */

import type {
  Color,
  ColorInput,
  ColorModel,
  ColorType,
  RGBColor,
  CMYKColor,
  GrayColor,
  LABColor,
  HEXColor,
} from './types.js';

/**
 * Converts RGB color values to hexadecimal string
 * @param r - Red channel (0-255)
 * @param g - Green channel (0-255)
 * @param b - Blue channel (0-255)
 * @returns Hexadecimal color string (e.g., "#FF0000")
 */
export function rgbToHex({ r, g, b }: Pick<RGBColor, 'r' | 'g' | 'b'>): string {
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

/**
 * Converts CMYK color values to hexadecimal RGB string
 * Note: This is a basic conversion without color profile management
 * @param c - Cyan (0-100)
 * @param m - Magenta (0-100)
 * @param y - Yellow (0-100)
 * @param k - Key/Black (0-100)
 * @returns Hexadecimal color string (e.g., "#FF0000")
 */
export function cmykToHex({ c, m, y, k }: Pick<CMYKColor, 'c' | 'm' | 'y' | 'k'>): string {
  return rgbToHex({
    r: Math.round(255 * (1 - c / 100) * (1 - k / 100)),
    g: Math.round(255 * (1 - m / 100) * (1 - k / 100)),
    b: Math.round(255 * (1 - y / 100) * (1 - k / 100)),
  });
}

/**
 * Converts a buffer segment to UTF-16 string
 * @param buffer - Buffer to read from
 * @param position - Starting position in buffer
 * @param length - Number of characters to read
 * @returns Decoded UTF-16 string
 */
export function bufferToUTF16(buffer: Buffer, position: number, length: number): string {
  let name = '';
  let index = 0;

  // Read UTF-16 big-endian characters (excluding null terminator)
  while (index < length - 1) {
    name += String.fromCharCode(buffer.readUInt16BE(position + index * 2));
    index += 1;
  }

  return name;
}

/**
 * Converts a UTF-16 string to a buffer
 * @param str - String to encode
 * @returns Buffer containing UTF-16 big-endian encoded string with null terminator
 */
export function utf16ToBuffer(str: string): Buffer {
  // +1 for null terminator
  const buffer = Buffer.alloc((str.length + 1) * 2);

  for (let i = 0; i < str.length; i++) {
    buffer.writeUInt16BE(str.charCodeAt(i), i * 2);
  }

  // Write null terminator
  buffer.writeUInt16BE(0, str.length * 2);

  return buffer;
}

/**
 * Asserts a condition or throws an error
 * @param condition - Condition to check
 * @param message - Error message if condition is false
 * @param ErrorType - Type of error to throw
 */
export function assert(
  condition: boolean,
  message: string,
  ErrorType: ErrorConstructor = Error
): asserts condition {
  if (!condition) {
    throw new ErrorType(message);
  }
}

/**
 * Converts a hexadecimal color string to RGB values
 * @param hex - Hex color string (e.g., "#FF0000" or "FF0000")
 * @returns RGB values object
 */
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  // Remove # if present
  const cleanHex = hex.replace(/^#/, '');

  // Handle 3-digit hex codes
  const fullHex = cleanHex.length === 3
    ? cleanHex.split('').map(char => char + char).join('')
    : cleanHex;

  const num = parseInt(fullHex, 16);

  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

/**
 * Converts CMYK to RGB color values
 * Note: This is a basic conversion without color profile management
 * @param c - Cyan (0-100)
 * @param m - Magenta (0-100)
 * @param y - Yellow (0-100)
 * @param k - Key/Black (0-100)
 * @returns RGB values object
 */
export function cmykToRgb({ c, m, y, k }: Pick<CMYKColor, 'c' | 'm' | 'y' | 'k'>): { r: number; g: number; b: number } {
  return {
    r: Math.round(255 * (1 - c / 100) * (1 - k / 100)),
    g: Math.round(255 * (1 - m / 100) * (1 - k / 100)),
    b: Math.round(255 * (1 - y / 100) * (1 - k / 100)),
  };
}

/**
 * Converts RGB to CMYK color values
 * Note: This is a basic conversion
 * @param r - Red (0-255)
 * @param g - Green (0-255)
 * @param b - Blue (0-255)
 * @returns CMYK values object
 */
export function rgbToCmyk({ r, g, b }: Pick<RGBColor, 'r' | 'g' | 'b'>): { c: number; m: number; y: number; k: number } {
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;

  const k = 1 - Math.max(rNorm, gNorm, bNorm);

  if (k === 1) {
    return { c: 0, m: 0, y: 0, k: 100 };
  }

  return {
    c: Math.round(((1 - rNorm - k) / (1 - k)) * 100),
    m: Math.round(((1 - gNorm - k) / (1 - k)) * 100),
    y: Math.round(((1 - bNorm - k) / (1 - k)) * 100),
    k: Math.round(k * 100),
  };
}

/**
 * Converts any color to RGB format
 * @param color - Input color in any format
 * @returns RGB color object
 */
export function toRgbColor(color: Color | ColorInput, defaultType: ColorType = 'normal'): RGBColor {
  const type = ('type' in color && color.type) ? color.type : defaultType;

  switch (color.model) {
    case 'RGB':
      return {
        model: 'RGB',
        r: color.r,
        g: color.g,
        b: color.b,
        type,
        hex: rgbToHex(color),
      };
    case 'HEX': {
      const rgb = hexToRgb(color.hex);
      return {
        model: 'RGB',
        ...rgb,
        type,
        hex: color.hex.startsWith('#') ? color.hex : `#${color.hex}`,
      };
    }
    case 'CMYK': {
      const rgb = cmykToRgb(color);
      return {
        model: 'RGB',
        ...rgb,
        type,
        hex: rgbToHex(rgb),
      };
    }
    case 'Gray': {
      const value = Math.round(color.gray * 255);
      return {
        model: 'RGB',
        r: value,
        g: value,
        b: value,
        type,
        hex: rgbToHex({ r: value, g: value, b: value }),
      };
    }
    case 'LAB':
      // For LAB, we'll use a simplified conversion
      // This is not color-accurate but provides a reasonable approximation
      throw new Error('LAB to RGB conversion is not fully supported. Please use RGB, CMYK, HEX, or Gray.');
    default:
      throw new Error(`Unsupported color model: ${(color as any).model}`);
  }
}

/**
 * Converts any color to HEX format
 * @param color - Input color in any format
 * @returns HEX color object
 */
export function toHexColor(color: Color | ColorInput, defaultType: ColorType = 'normal'): HEXColor {
  const type = ('type' in color && color.type) ? color.type : defaultType;

  switch (color.model) {
    case 'HEX':
      return {
        model: 'HEX',
        hex: color.hex.startsWith('#') ? color.hex : `#${color.hex}`,
        type,
      };
    case 'RGB':
      return {
        model: 'HEX',
        hex: rgbToHex(color),
        type,
      };
    case 'CMYK':
      return {
        model: 'HEX',
        hex: cmykToHex(color),
        type,
      };
    case 'Gray': {
      const value = Math.round(color.gray * 255);
      return {
        model: 'HEX',
        hex: rgbToHex({ r: value, g: value, b: value }),
        type,
      };
    }
    case 'LAB':
      throw new Error('LAB to HEX conversion is not fully supported. Please use RGB, CMYK, HEX, or Gray.');
    default:
      throw new Error(`Unsupported color model: ${(color as any).model}`);
  }
}

/**
 * Converts any color to the specified model
 * @param color - Input color in any format
 * @param targetModel - Target color model
 * @param defaultType - Default color type if not specified
 * @returns Color in the target model
 */
export function convertColorToModel(
  color: Color | ColorInput,
  targetModel: ColorModel,
  defaultType: ColorType = 'normal'
): Color | HEXColor {
  switch (targetModel) {
    case 'RGB':
      return toRgbColor(color, defaultType);
    case 'HEX':
      return toHexColor(color, defaultType);
    case 'CMYK': {
      if (color.model === 'CMYK') {
        const type = ('type' in color && color.type) ? color.type : defaultType;
        return { ...color, type } as CMYKColor;
      }
      // Convert to RGB first, then to CMYK
      const rgb = toRgbColor(color, defaultType);
      const cmyk = rgbToCmyk(rgb);
      return {
        model: 'CMYK',
        ...cmyk,
        type: rgb.type,
        hex: rgbToHex(rgb),
      };
    }
    case 'Gray': {
      if (color.model === 'Gray') {
        const type = ('type' in color && color.type) ? color.type : defaultType;
        return { ...color, type } as GrayColor;
      }
      // Convert to RGB first, then to grayscale using luminance formula
      const rgb = toRgbColor(color, defaultType);
      const gray = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
      return {
        model: 'Gray',
        gray,
        type: rgb.type,
      };
    }
    case 'LAB': {
      if (color.model === 'LAB') {
        const type = ('type' in color && color.type) ? color.type : defaultType;
        return { ...color, type } as LABColor;
      }
      throw new Error('Conversion to LAB is not supported. LAB colors must be provided directly.');
    }
    default:
      throw new Error(`Unsupported target model: ${targetModel}`);
  }
}
