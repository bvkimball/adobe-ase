import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { readAse, writeAse } from '../src/index.js';
import type { AseStructureInput, ColorEntry, RGBColor, CMYKColor, HEXColor } from '../src/index.js';

describe('ASE Library', () => {
  describe('readAse', () => {
    it('should read a valid ASE file with default HEX normalization', () => {
      const buffer = readFileSync(join(__dirname, 'fixtures', 'crayola-crayons-with-names.ase'));
      const result = readAse(buffer);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);

      // Check that colors are normalized to HEX by default
      const colorEntries = result.filter((item) => item.type === 'color') as ColorEntry[];
      if (colorEntries.length > 0) {
        const firstColor = colorEntries[0].color as HEXColor;
        expect(firstColor.model).toBe('HEX');
        expect(firstColor.hex).toMatch(/^#[0-9a-f]{6}$/i);
      }
    });

    it('should read a valid ASE file without normalization', () => {
      const buffer = readFileSync(join(__dirname, 'fixtures', 'crayola-crayons-with-names.ase'));
      const result = readAse(buffer, { normalizeToModel: undefined });

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should throw error for invalid buffer', () => {
      expect(() => readAse('not a buffer' as any)).toThrow(TypeError);
    });

    it('should throw error for invalid signature', () => {
      const invalidBuffer = Buffer.alloc(12);
      invalidBuffer.writeUInt32BE(0x12345678, 0);
      expect(() => readAse(invalidBuffer)).toThrow('Invalid file signature');
    });

    it('should throw error for unsupported version', () => {
      const invalidBuffer = Buffer.alloc(12);
      invalidBuffer.writeUInt32BE(0x41534546, 0); // ASEF signature
      invalidBuffer.writeUInt16BE(2, 4); // Wrong major version
      invalidBuffer.writeUInt16BE(0, 6);
      expect(() => readAse(invalidBuffer)).toThrow('Only version 1.0');
    });

    it('should normalize to RGB when specified', () => {
      const buffer = readFileSync(join(__dirname, 'fixtures', 'crayola-crayons-with-names.ase'));
      const result = readAse(buffer, { normalizeToModel: 'RGB' });

      const rgbColors = result.filter(
        (item) => item.type === 'color' && item.color.model === 'RGB'
      ) as ColorEntry[];

      expect(rgbColors.length).toBeGreaterThan(0);

      const firstColor = rgbColors[0].color as RGBColor;
      expect(firstColor.model).toBe('RGB');
      expect(firstColor.r).toBeGreaterThanOrEqual(0);
      expect(firstColor.r).toBeLessThanOrEqual(255);
      expect(firstColor.g).toBeGreaterThanOrEqual(0);
      expect(firstColor.g).toBeLessThanOrEqual(255);
      expect(firstColor.b).toBeGreaterThanOrEqual(0);
      expect(firstColor.b).toBeLessThanOrEqual(255);
      expect(firstColor.hex).toMatch(/^#[0-9a-f]{6}$/i);
    });

    it('should correctly parse color names', () => {
      const buffer = readFileSync(join(__dirname, 'fixtures', 'crayola-crayons-with-names.ase'));
      const result = readAse(buffer);

      const colorEntries = result.filter((item) => item.type === 'color') as ColorEntry[];
      expect(colorEntries.length).toBeGreaterThan(0);

      colorEntries.forEach((entry) => {
        expect(entry.name).toBeDefined();
        expect(typeof entry.name).toBe('string');
      });
    });

    it('should correctly parse groups if present', () => {
      const buffer = readFileSync(join(__dirname, 'fixtures', 'crayola-crayons-with-names.ase'));
      const result = readAse(buffer);

      const groups = result.filter((item) => item.type === 'group');

      groups.forEach((group) => {
        expect(group.name).toBeDefined();
        expect(typeof group.name).toBe('string');
        expect(Array.isArray(group.entries)).toBe(true);
      });
    });
  });

  describe('writeAse', () => {
    it('should write a valid ASE buffer with RGB colors', () => {
      const structure: AseStructureInput = [
        {
          type: 'color',
          name: 'Red',
          color: {
            model: 'RGB',
            r: 255,
            g: 0,
            b: 0,
            type: 'normal',
          },
        },
        {
          type: 'color',
          name: 'Green',
          color: {
            model: 'RGB',
            r: 0,
            g: 255,
            b: 0,
            type: 'normal',
          },
        },
      ];

      const buffer = writeAse(structure);

      expect(Buffer.isBuffer(buffer)).toBe(true);
      expect(buffer.length).toBeGreaterThan(12); // At least header size

      // Verify signature
      expect(buffer.readUInt32BE(0)).toBe(0x41534546); // ASEF
      expect(buffer.readUInt16BE(4)).toBe(1); // Major version
      expect(buffer.readUInt16BE(6)).toBe(0); // Minor version
      expect(buffer.readUInt32BE(8)).toBe(2); // Two blocks
    });

    it('should write RGB colors without specifying type (defaults to normal)', () => {
      const structure: AseStructureInput = [
        {
          type: 'color',
          name: 'Blue',
          color: {
            model: 'RGB',
            r: 0,
            g: 0,
            b: 255,
            // type not specified, should default to 'normal'
          },
        },
      ];

      const buffer = writeAse(structure);

      expect(Buffer.isBuffer(buffer)).toBe(true);
      expect(buffer.readUInt32BE(0)).toBe(0x41534546); // ASEF

      // Read back and verify type defaults to normal
      const parsed = readAse(buffer, { normalizeToModel: 'RGB' });
      expect(parsed.length).toBe(1);
      const color = (parsed[0] as ColorEntry).color as RGBColor;
      expect(color.type).toBe('normal');
    });

    it('should write HEX colors by converting to RGB', () => {
      const structure: AseStructureInput = [
        {
          type: 'color',
          name: 'Purple',
          color: {
            model: 'HEX',
            hex: '#800080',
          },
        },
      ];

      const buffer = writeAse(structure);

      expect(Buffer.isBuffer(buffer)).toBe(true);
      expect(buffer.readUInt32BE(0)).toBe(0x41534546); // ASEF

      // Read back and verify conversion
      const parsed = readAse(buffer, { normalizeToModel: 'RGB' });
      expect(parsed.length).toBe(1);
      const color = (parsed[0] as ColorEntry).color as RGBColor;
      expect(color.model).toBe('RGB');
      expect(color.r).toBe(128);
      expect(color.g).toBe(0);
      expect(color.b).toBe(128);
      expect(color.type).toBe('normal');
    });

    it('should write a valid ASE buffer with CMYK colors', () => {
      const structure: AseStructureInput = [
        {
          type: 'color',
          name: 'Cyan',
          color: {
            model: 'CMYK',
            c: 100,
            m: 0,
            y: 0,
            k: 0,
            type: 'normal',
          },
        },
      ];

      const buffer = writeAse(structure);

      expect(Buffer.isBuffer(buffer)).toBe(true);
      expect(buffer.readUInt32BE(0)).toBe(0x41534546); // ASEF
    });

    it('should write a valid ASE buffer with groups', () => {
      const structure: AseStructureInput = [
        {
          type: 'group',
          name: 'Primary Colors',
          entries: [
            {
              type: 'color',
              name: 'Red',
              color: {
                model: 'RGB',
                r: 255,
                g: 0,
                b: 0,
                type: 'normal',
              },
            },
            {
              type: 'color',
              name: 'Blue',
              color: {
                model: 'RGB',
                r: 0,
                g: 0,
                b: 255,
                type: 'normal',
              },
            },
          ],
        },
      ];

      const buffer = writeAse(structure);

      expect(Buffer.isBuffer(buffer)).toBe(true);
      // Group start + 2 colors + group end = 4 blocks
      expect(buffer.readUInt32BE(8)).toBe(4);
    });

    it('should write Gray colors correctly', () => {
      const structure: AseStructureInput = [
        {
          type: 'color',
          name: 'Medium Gray',
          color: {
            model: 'Gray',
            gray: 0.5,
            type: 'normal',
          },
        },
      ];

      const buffer = writeAse(structure);

      expect(Buffer.isBuffer(buffer)).toBe(true);
      expect(buffer.readUInt32BE(0)).toBe(0x41534546);
    });

    it('should write LAB colors correctly', () => {
      const structure: AseStructureInput = [
        {
          type: 'color',
          name: 'Lab Color',
          color: {
            model: 'LAB',
            lightness: 50,
            a: 25,
            b: -25,
            type: 'normal',
          },
        },
      ];

      const buffer = writeAse(structure);

      expect(Buffer.isBuffer(buffer)).toBe(true);
      expect(buffer.readUInt32BE(0)).toBe(0x41534546);
    });
  });

  describe('round-trip conversion', () => {
    it('should maintain data integrity for RGB colors', () => {
      const original: AseStructureInput = [
        {
          type: 'color',
          name: 'Test Red',
          color: {
            model: 'RGB',
            r: 255,
            g: 100,
            b: 50,
            type: 'global',
          },
        },
      ];

      const buffer = writeAse(original);
      const parsed = readAse(buffer, { normalizeToModel: 'RGB' });

      expect(parsed.length).toBe(1);
      expect(parsed[0].type).toBe('color');

      const color = (parsed[0] as ColorEntry).color as RGBColor;
      expect(color.model).toBe('RGB');
      expect(color.r).toBe(255);
      expect(color.g).toBe(100);
      expect(color.b).toBe(50);
      expect(color.type).toBe('global');
    });

    it('should maintain data integrity for CMYK colors', () => {
      const original: AseStructureInput = [
        {
          type: 'color',
          name: 'Test Cyan',
          color: {
            model: 'CMYK',
            c: 100,
            m: 50,
            y: 25,
            k: 10,
            type: 'spot',
          },
        },
      ];

      const buffer = writeAse(original);
      const parsed = readAse(buffer, { normalizeToModel: 'CMYK' });

      expect(parsed.length).toBe(1);
      const color = (parsed[0] as ColorEntry).color as CMYKColor;
      expect(color.model).toBe('CMYK');
      expect(color.c).toBe(100);
      expect(color.m).toBe(50);
      expect(color.y).toBe(25);
      expect(color.k).toBe(10);
      expect(color.type).toBe('spot');
    });

    it('should maintain data integrity with groups', () => {
      const original: AseStructureInput = [
        {
          type: 'group',
          name: 'Test Group',
          entries: [
            {
              type: 'color',
              name: 'Color 1',
              color: {
                model: 'RGB',
                r: 128,
                g: 128,
                b: 128,
                type: 'normal',
              },
            },
          ],
        },
      ];

      const buffer = writeAse(original);
      const parsed = readAse(buffer, { normalizeToModel: 'RGB' });

      expect(parsed.length).toBe(1);
      expect(parsed[0].type).toBe('group');

      const group = parsed[0];
      if (group.type === 'group') {
        expect(group.name).toBe('Test Group');
        expect(group.entries.length).toBe(1);
        expect(group.entries[0].name).toBe('Color 1');
      }
    });

    it('should handle reading and writing real ASE file', () => {
      const buffer = readFileSync(join(__dirname, 'fixtures', 'crayola-crayons-with-names.ase'));
      const original = readAse(buffer);

      const written = writeAse(original);
      const reparsed = readAse(written);

      expect(reparsed.length).toBe(original.length);

      // Compare structure
      for (let i = 0; i < original.length; i++) {
        expect(reparsed[i].type).toBe(original[i].type);
        expect(reparsed[i].name).toBe(original[i].name);

        if (original[i].type === 'color' && reparsed[i].type === 'color') {
          const origColor = (original[i] as ColorEntry).color;
          const repColor = (reparsed[i] as ColorEntry).color;
          expect(repColor.model).toBe(origColor.model);
        }
      }
    });

    it('should handle HEX to RGB round-trip', () => {
      const original: AseStructureInput = [
        {
          type: 'color',
          name: 'Orange',
          color: {
            model: 'HEX',
            hex: '#FF8800',
          },
        },
      ];

      const buffer = writeAse(original);
      const parsed = readAse(buffer); // Default to HEX

      expect(parsed.length).toBe(1);
      const entry = parsed[0] as ColorEntry;
      const color = entry.color as any;
      expect(color.model).toBe('HEX');
      expect(color.hex.toUpperCase()).toBe('#FF8800');
    });
  });
});
