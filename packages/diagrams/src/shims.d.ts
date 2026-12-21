declare module "wavedrom" {
  export function renderAny(index: number, source: unknown, waveSkin: unknown): unknown;
  export const waveSkin: unknown;
  export const onml: { stringify(jsonml: unknown): string };
}
