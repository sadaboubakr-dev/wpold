/// <reference types="vite/client" />

declare module 'algeria-locations' {
  export function getWilayas(): any[];
  export function getDairasByWilayaId(wilayaId: number | string): any[];
  export function getCommunesByWilayaId(wilayaId: number | string): any[];
  export function getCommunesByDairaId(dairaId: number | string): any[];
  export const wilayas: any[];
  export const dairas: any[];
  export const communes: any[];
}

declare module 'virtual:pwa-register' {
  export function registerSW(options?: any): (reloadPage?: boolean) => Promise<void>;
}
