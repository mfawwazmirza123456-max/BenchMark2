declare module 'gifenc' {
  export type PaletteRGB = number[][];

  export interface GIFFrameOptions {
    palette?: PaletteRGB;
    delay?: number;
    repeat?: number;
    transparent?: boolean;
    transparentIndex?: number;
    dispose?: number;
    colorDepth?: number;
  }

  export interface GIFEncoderInstance {
    reset(): void;
    finish(): void;
    bytes(): Uint8Array;
    bytesView(): Uint8Array;
    writeHeader(): void;
    writeFrame(index: Uint8Array, width: number, height: number, opts?: GIFFrameOptions): void;
  }

  export function GIFEncoder(opts?: { initialCapacity?: number; auto?: boolean }): GIFEncoderInstance;
  export function quantize(rgba: Uint8Array | Uint8ClampedArray, maxColors: number): PaletteRGB;
  export function applyPalette(rgba: Uint8Array | Uint8ClampedArray, palette: PaletteRGB): Uint8Array;
}
