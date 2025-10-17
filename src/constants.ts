/**
 * ASE file format constants
 */

/** ASE file signature bytes: 'ASEF' */
export const ASE_SIGNATURE = 0x41534546;

/** Major version number (1.0 format) */
export const ASE_VERSION_MAJOR = 1;

/** Minor version number (1.0 format) */
export const ASE_VERSION_MINOR = 0;

/** Block type identifier for color entries */
export const ASE_BLOCK_TYPE_COLOR = 0x0001;

/** Block type identifier for group start markers */
export const ASE_BLOCK_TYPE_GROUP_START = 0xc001;

/** Block type identifier for group end markers */
export const ASE_BLOCK_TYPE_GROUP_END = 0xc002;

/** Color type classifications */
export const ASE_COLOR_TYPES = ['global', 'spot', 'normal'] as const;
