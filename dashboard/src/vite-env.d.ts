/// <reference types="vite/client" />

declare module '@svg-maps/brazil' {
  export interface SvgMapLocation {
    id: string;
    name: string;
    path: string;
  }

  export interface SvgMap {
    label: string;
    viewBox: string;
    locations: SvgMapLocation[];
  }

  const brazilMap: SvgMap;
  export default brazilMap;
}
