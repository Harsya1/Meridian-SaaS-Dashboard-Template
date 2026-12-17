import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import countriesTopo from 'world-atlas/countries-110m.json';

let cachedWorldGeoJson: GeoJSON.FeatureCollection | null = null;

export function getWorldCountriesGeoJson(): GeoJSON.FeatureCollection {
  if (cachedWorldGeoJson) return cachedWorldGeoJson;
  const topology = countriesTopo as unknown as Topology<{ countries: GeometryCollection }>;
  const fc = feature(topology, topology.objects.countries) as unknown as GeoJSON.FeatureCollection;
  cachedWorldGeoJson = fc;
  return fc;
}
