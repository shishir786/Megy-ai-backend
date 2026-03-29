declare module "node-geocoder" {
  interface GeocodeOptions {
    provider?: string;
    timeout?: number;
    [key: string]: any;
  }

  interface GeocodeResult {
    latitude: number;
    longitude: number;
    city?: string;
    country?: string;
    countryCode?: string;
    [key: string]: any;
  }

  interface NodeGeocoder {
    geocode(query: string | Record<string, any>): Promise<GeocodeResult[]>;
  }

  function NodeGeocoder(options?: GeocodeOptions): NodeGeocoder;

  export default NodeGeocoder;
}
