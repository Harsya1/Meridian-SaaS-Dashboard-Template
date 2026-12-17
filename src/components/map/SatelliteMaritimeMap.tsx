import React, { useEffect, useMemo, useRef, useState } from 'react';
import Map, { Layer, Marker, Source, type MapRef } from '@vis.gl/react-maplibre';
import type { StyleSpecification } from 'maplibre-gl';
import {
  Anchor,
  ArrowRight,
  CloudRain,
  Compass,
  Globe,
  Layers,
  Maximize2,
  Minimize2,
  Wind,
} from 'lucide-react';
import { useOperations } from '../../context/OperationsContext';
import { MARITIME_WEATHER_STATIONS } from '../../data/seedData';
import { formatCoordinates, interpolateAlongWaypoints, splitRouteAtProgress } from '../../lib/geo';
import { getWorldCountriesGeoJson } from '../../lib/worldAtlas';
import { ShipMarkerAsset } from '../icons/MaritimeAssets';
import { DecryptedText } from '../fx/DecryptedText';
import { Magnet } from '../fx/Magnet';
import type { BasemapStyle } from '../../types/maritime';

interface SatelliteMaritimeMapProps {
  variant?: 'hybrid' | 'split';
}

const CARTO_POSITRON_STYLE = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';
const CARTO_DARK_STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

function buildSatelliteStyle(worldGeoJson: GeoJSON.FeatureCollection): StyleSpecification {
  return {
    version: 8,
    name: 'MERIDIAN Esri World Imagery',
    sources: {
      'world-fallback': {
        type: 'geojson',
        data: worldGeoJson,
      },
      'esri-satellite': {
        type: 'raster',
        tiles: [
          'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 18,
        attribution: 'Esri World Imagery',
      },
    },
    layers: [
      {
        id: 'ocean-bg',
        type: 'background',
        paint: { 'background-color': '#071324' },
      },
      {
        id: 'world-land-fallback',
        type: 'fill',
        source: 'world-fallback',
        paint: {
          'fill-color': '#13263d',
          'fill-outline-color': '#234266',
        },
      },
      {
        id: 'esri-satellite-layer',
        type: 'raster',
        source: 'esri-satellite',
        paint: {
          'raster-opacity': 0.96,
          'raster-saturation': -0.08,
          'raster-contrast': 0.08,
        },
      },
    ],
  };
}

function buildOfflineVectorStyle(
  worldGeoJson: GeoJSON.FeatureCollection,
  dark: boolean,
): StyleSpecification {
  return {
    version: 8,
    name: 'MERIDIAN Offline Hydrographic Chart',
    sources: {
      'world-fallback': {
        type: 'geojson',
        data: worldGeoJson,
      },
    },
    layers: [
      {
        id: 'ocean-bg',
        type: 'background',
        paint: { 'background-color': dark ? '#08111f' : '#e6eff8' },
      },
      {
        id: 'world-land',
        type: 'fill',
        source: 'world-fallback',
        paint: {
          'fill-color': dark ? '#16243a' : '#f8fafc',
          'fill-outline-color': dark ? '#2a4163' : '#cbd5e1',
        },
      },
    ],
  };
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

const PORT_DOT_COLORS: Record<string, string> = {
  SGSIN: '#3B82F6',
  NLRTM: '#F59E0B',
  IDJKT: '#10B981',
  CNSHA: '#06B6D4',
  EGPSD: '#10B981',
  AEJEA: '#F59E0B',
  KRPUS: '#60A5FA',
  MYPKG: '#34D399',
  DEHAM: '#38BDF8',
};

export const SatelliteMaritimeMap: React.FC<SatelliteMaritimeMapProps> = ({
  variant = 'hybrid',
}) => {
  const {
    prefs,
    ports,
    vessels,
    selectedVessel,
    selectVessel,
    focusPort,
    setBasemap,
    toggleSeamarks,
    togglePitch3d,
    showWeatherOverlay,
    toggleWeatherOverlay,
    scrubVesselProgress,
    setActiveNav,
    mapTarget,
  } = useOperations();

  const mapRef = useRef<MapRef | null>(null);
  const [webglOk] = useState<boolean>(() => detectWebGLSupport());
  const [offlineFallback, setOfflineFallback] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const fitAllFleet = () => {
    if (!mapRef.current) return;
    mapRef.current.fitBounds(
      [
        [-10, -9],
        [133, 56],
      ],
      {
        padding: { top: 64, bottom: 64, left: 48, right: 48 },
        pitch: 0,
        bearing: 0,
        duration: 850,
      },
    );
  };

  const worldGeoJson = useMemo(() => getWorldCountriesGeoJson(), []);

  const mapStyle = useMemo<string | StyleSpecification>(() => {
    if (offlineFallback) {
      return buildOfflineVectorStyle(worldGeoJson, prefs.basemap !== 'light');
    }
    if (prefs.basemap === 'satellite') {
      return buildSatelliteStyle(worldGeoJson);
    }
    if (prefs.basemap === 'light') {
      return CARTO_POSITRON_STYLE;
    }
    return CARTO_DARK_STYLE;
  }, [offlineFallback, prefs.basemap, worldGeoJson]);

  // Trigger map resize cleanly when toggling fullscreen map mode
  useEffect(() => {
    if (!mapRef.current) return;
    const t = window.setTimeout(() => {
      mapRef.current?.resize();
      if (isFullscreen) {
        fitAllFleet();
      }
    }, 120);
    return () => window.clearTimeout(t);
  }, [isFullscreen]);

  // Smooth flyTo when user selects a vessel or port
  useEffect(() => {
    if (!mapTarget || !mapRef.current) return;
    mapRef.current.flyTo({
      center: mapTarget.coords,
      zoom: mapTarget.zoom,
      pitch: mapTarget.pitch ?? (prefs.pitch3d ? 45 : 0),
      duration: 1100,
      essential: true,
    });
  }, [mapTarget, prefs.pitch3d]);

  // Sync 3D pitch toggle smoothly (ensure sufficient zoom so satellite horizon tiles stay 100% filled)
  useEffect(() => {
    if (!mapRef.current || !mapLoaded) return;
    const currentZoom = mapRef.current.getZoom();
    mapRef.current.easeTo({
      pitch: prefs.pitch3d ? 36 : 0,
      bearing: prefs.pitch3d ? -10 : 0,
      zoom: prefs.pitch3d ? Math.max(currentZoom, 4.6) : currentZoom,
      duration: 650,
    });
  }, [prefs.pitch3d, mapLoaded]);

  // Animated Sea-Lane Flow (lightweight 120ms dasharray step so WebGL stays ultra-smooth)
  useEffect(() => {
    if (!mapLoaded || !webglOk) return;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const dashSeq: number[][] = [
      [0, 3, 2.5],
      [0.5, 3, 2],
      [1, 3, 1.5],
      [1.5, 3, 1],
      [2, 3, 0.5],
      [2.5, 3, 0],
      [0, 0.5, 2.5, 2.5],
      [0, 1, 2.5, 2],
      [0, 1.5, 2.5, 1.5],
      [0, 2, 2.5, 1],
      [0, 2.5, 2.5, 0.5],
    ];
    let step = 0;

    const timer = window.setInterval(() => {
      if (document.hidden || !mapRef.current) return;
      step = (step + 1) % dashSeq.length;
      const mapInst = mapRef.current.getMap();
      if (mapInst?.getLayer('active-route-remaining-line')) {
        try {
          mapInst.setPaintProperty('active-route-remaining-line', 'line-dasharray', dashSeq[step]);
        } catch {
          // Ignore transient style-swap states
        }
      }
    }, 130);

    return () => window.clearInterval(timer);
  }, [mapLoaded, webglOk, prefs.basemap]);

  // Build GeoJSON sea-lanes for selected vessel + secondary fleet lanes
  const routesGeoJson = useMemo(() => {
    const selectedSplit = splitRouteAtProgress(selectedVessel.waypoints, selectedVessel.progress);
    const secondaryFeatures: GeoJSON.Feature[] = vessels
      .filter((v) => v.id !== selectedVessel.id)
      .map((v) => ({
        type: 'Feature',
        properties: { id: v.id, status: v.status },
        geometry: {
          type: 'LineString',
          coordinates: v.waypoints,
        },
      }));

    return {
      completed: {
        type: 'FeatureCollection' as const,
        features: [
          {
            type: 'Feature' as const,
            properties: { role: 'completed' },
            geometry: {
              type: 'LineString' as const,
              coordinates: selectedSplit.completed,
            },
          },
        ],
      },
      remaining: {
        type: 'FeatureCollection' as const,
        features: [
          {
            type: 'Feature' as const,
            properties: { role: 'remaining' },
            geometry: {
              type: 'LineString' as const,
              coordinates: selectedSplit.remaining,
            },
          },
        ],
      },
      secondary: {
        type: 'FeatureCollection' as const,
        features: secondaryFeatures,
      },
      // Place badge just ahead of vessel so it remains inside viewport in both global & zoomed Split views
      midRemaining: interpolateAlongWaypoints(selectedSplit.remaining, 0.1).coords,
    };
  }, [selectedVessel, vessels]);

  const basemapTitle =
    prefs.basemap === 'satellite'
      ? `Esri World Imagery${prefs.showSeamarks ? ' · OpenSeaMap' : ''} (0 Key)`
      : prefs.basemap === 'light'
        ? `CARTO Positron GL${prefs.showSeamarks ? ' · OpenSeaMap' : ''}`
        : `CARTO Dark Matter GL${prefs.showSeamarks ? ' · OpenSeaMap' : ''}`;

  const teuPct = ((selectedVessel.teuLoaded / selectedVessel.teuCapacity) * 100).toFixed(1);

  const initialView = useMemo(
    () =>
      variant === 'split'
        ? {
            longitude: 54.0,
            latitude: 23.0,
            zoom: 3.4,
            pitch: prefs.pitch3d ? 36 : 0,
            bearing: prefs.pitch3d ? -10 : 0,
          }
        : {
            longitude: 64.0,
            latitude: 23.0,
            zoom: 1.95,
            pitch: prefs.pitch3d ? 36 : 0,
            bearing: 0,
          },
    // Intentionally initial mount view only
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const basemapButtons: Array<{ id: BasemapStyle; label: string }> = [
    { id: 'satellite', label: 'Satellite' },
    { id: 'light', label: 'Chart Light' },
    { id: 'dark', label: 'Bridge Dark' },
  ];

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-3 z-40 overflow-hidden rounded-2xl border border-slate-700/80 bg-[#071324] shadow-2xl select-none'
          : 'relative h-full w-full overflow-hidden bg-[#071324] select-none'
      }
    >
      {webglOk ? (
        <Map
          ref={mapRef}
          initialViewState={initialView}
          mapStyle={mapStyle}
          attributionControl={{ compact: true }}
          reuseMaps
          onLoad={() => {
            setMapLoaded(true);
            if (variant === 'hybrid') {
              window.setTimeout(() => fitAllFleet(), 150);
            }
          }}
          onError={(evt) => {
            const msg = String(evt?.error?.message ?? '');
            const sourceId = (evt as { sourceId?: string } | undefined)?.sourceId;
            // buildSatelliteStyle already has a built-in vector fallback underneath Esri tiles,
            // and OpenSeaMap tile errors must never downgrade the primary basemap.
            if (
              prefs.basemap !== 'satellite' &&
              sourceId !== 'openseamap-seamarks' &&
              (msg.includes('Failed to fetch') || msg.includes('style'))
            ) {
              setOfflineFallback(true);
            }
          }}
          style={{ width: '100%', height: '100%' }}
        >
          {/* Optional OpenSeaMap Nautical Seamarks Overlay */}
          {prefs.showSeamarks && !offlineFallback && (
            <Source
              id="openseamap-seamarks"
              type="raster"
              tiles={['https://tiles.openseamap.org/seamark/{z}/{y}/{x}.png']}
              tileSize={256}
              maxzoom={18}
            >
              <Layer
                id="openseamap-seamarks-layer"
                type="raster"
                paint={{ 'raster-opacity': 0.85 }}
              />
            </Source>
          )}

          {/* Secondary Fleet Corridors */}
          <Source id="secondary-routes" type="geojson" data={routesGeoJson.secondary}>
            <Layer
              id="secondary-routes-line"
              type="line"
              paint={{
                'line-color': prefs.basemap === 'light' ? '#64748b' : '#94a3b8',
                'line-width': 1.4,
                'line-opacity': 0.35,
                'line-dasharray': [2, 3],
              }}
            />
          </Source>

          {/* Active Vessel Completed Corridor Glow */}
          <Source id="active-route-completed" type="geojson" data={routesGeoJson.completed}>
            <Layer
              id="active-route-completed-glow"
              type="line"
              paint={{
                'line-color': selectedVessel.hasReeferAlert ? '#FB7185' : '#10B981',
                'line-width': 6,
                'line-opacity': 0.28,
                'line-blur': 3,
              }}
            />
            <Layer
              id="active-route-completed-line"
              type="line"
              paint={{
                'line-color': selectedVessel.hasReeferAlert ? '#F43F5E' : '#10B981',
                'line-width': 2.6,
                'line-opacity': 0.95,
              }}
            />
          </Source>

          {/* Active Vessel Remaining Corridor (Dashed) */}
          <Source id="active-route-remaining" type="geojson" data={routesGeoJson.remaining}>
            <Layer
              id="active-route-remaining-line"
              type="line"
              paint={{
                'line-color': prefs.basemap === 'light' ? '#2563EB' : '#38BDF8',
                'line-width': 2.2,
                'line-opacity': 0.9,
                'line-dasharray': [2.5, 2],
              }}
            />
          </Source>

          {/* Floating Route Transit Badge anchored cleanly next to active vessel */}
          <Marker
            longitude={selectedVessel.currentCoords[0]}
            latitude={selectedVessel.currentCoords[1]}
            anchor="bottom-left"
            offset={[14, -12]}
          >
            <div className="mrd-map-glass pointer-events-none flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium text-white shadow-lg">
              <span
                className={`h-2 w-2 rounded-full ${
                  selectedVessel.hasReeferAlert ? 'bg-rose-400' : 'bg-emerald-400'
                }`}
              />
              <span className="font-mono-tabular whitespace-nowrap">
                {variant === 'split' && selectedVessel.destinationPort === 'NLRTM'
                  ? 'Maasvlakte II · 38h'
                  : `In Transit · ${selectedVessel.etaRemainingHours}h`}
              </span>
            </div>
          </Marker>

          {/* Optional Maritime Weather & Sea-State Beacons */}
          {showWeatherOverlay &&
            MARITIME_WEATHER_STATIONS.map((wx) => {
              const isRough = wx.seaState === 'Rough Swell';
              return (
                <Marker
                  key={wx.id}
                  longitude={wx.coords[0]}
                  latitude={wx.coords[1]}
                  anchor="center"
                >
                  <div
                    data-testid={`wx-marker-${wx.id}`}
                    className={`pointer-events-none flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] font-semibold shadow-lg backdrop-blur-md ${
                      isRough
                        ? 'border-amber-400/70 bg-amber-950/85 text-amber-200'
                        : 'border-sky-400/50 bg-[#0B111E]/88 text-sky-200'
                    }`}
                  >
                    <Wind className="h-3 w-3 shrink-0" />
                    <span className="font-mono-tabular whitespace-nowrap">
                      {wx.windKnots}kn {wx.windDir} · {wx.waveHeightM}m
                    </span>
                  </div>
                </Marker>
              );
            })}

          {/* Port Hub Markers */}
          {ports.map((port) => {
            const isSelectedEndpoint =
              port.code === selectedVessel.originPort ||
              port.code === selectedVessel.destinationPort;
            const dotColor = PORT_DOT_COLORS[port.code] ?? '#38BDF8';
            // Prevent label collision for close hubs (MYPKG above dot, SGSIN below dot)
            const labelAbove = port.code === 'MYPKG' || port.code === 'DEHAM';
            return (
              <Marker
                key={port.code}
                longitude={port.coords[0]}
                latitude={port.coords[1]}
                anchor="center"
              >
                <button
                  type="button"
                  onClick={() => focusPort(port.code)}
                  title={`${port.name} (${port.code}) — ${port.terminal}`}
                  className={`group flex items-center gap-0.5 focus:outline-none ${
                    labelAbove ? 'flex-col-reverse -translate-y-2' : 'flex-col translate-y-1.5'
                  }`}
                >
                  <span
                    className={`rounded-full border border-white/80 shadow transition-transform group-hover:scale-125 ${
                      isSelectedEndpoint ? 'h-3 w-3 ring-4 ring-white/20' : 'h-2.5 w-2.5'
                    }`}
                    style={{ backgroundColor: dotColor }}
                  />
                  <span className="font-mono-tabular rounded bg-[#0B111E]/85 px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wide text-slate-100 shadow">
                    {port.code}
                  </span>
                </button>
              </Marker>
            );
          })}

          {/* Live AIS Vessel Markers — Custom FigCraft Top-Down Container Ship SVGs */}
          {vessels.map((vessel) => {
            const isSelected = vessel.id === selectedVessel.id;
            const isAlert = vessel.status === 'reefer_alert';
            const isDelayed = vessel.status === 'delayed';
            const isLoading = vessel.status === 'empty_loading';
            const auraColor = isAlert
              ? '#F43F5E'
              : isDelayed
                ? '#F59E0B'
                : isLoading
                  ? '#22D3EE'
                  : vessel.status === 'at_berth'
                    ? '#38BDF8'
                    : '#10B981';

            return (
              <Marker
                key={vessel.id}
                longitude={vessel.currentCoords[0]}
                latitude={vessel.currentCoords[1]}
                anchor="center"
              >
                <button
                  type="button"
                  data-testid={`vessel-marker-${vessel.id}`}
                  onClick={() => selectVessel(vessel.id, variant === 'split' ? 5.2 : 4.2)}
                  title={`${vessel.name} (${vessel.originPort} → ${vessel.destinationPort})`}
                  className="group relative flex items-center justify-center focus:outline-none"
                >
                  {(isSelected || isAlert || isLoading) && (
                    <span
                      className="mrd-beacon-pulse absolute h-10 w-10 rounded-full"
                      style={{ backgroundColor: `${auraColor}50` }}
                    />
                  )}
                  <span className="relative flex items-center justify-center transition-transform duration-200 group-hover:scale-115">
                    <ShipMarkerAsset
                      status={vessel.status}
                      headingDeg={vessel.liveHeadingDeg}
                      size={isSelected ? 40 : 32}
                      selected={isSelected}
                    />
                  </span>
                  <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 rounded bg-[#0B111E]/95 px-2 py-0.5 text-[9.5px] font-semibold whitespace-nowrap text-white opacity-0 shadow-lg transition group-hover:opacity-100">
                    {vessel.name}
                    {isLoading && vessel.autoLoadingProgress
                      ? ` · Loading ${vessel.autoLoadingProgress.loaded}/${vessel.autoLoadingProgress.target}`
                      : ''}
                  </span>
                </button>
              </Marker>
            );
          })}
        </Map>
      ) : (
        /* Graceful Offline / No-WebGL SVG Fallback */
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#091527] p-6 text-slate-200">
          <Compass className="mb-2 h-8 w-8 text-sky-400" />
          <p className="text-sm font-semibold">Hydrographic Vector Chart Fallback</p>
          <p className="font-mono-tabular mt-1 text-xs text-slate-400">
            {selectedVessel.name} · {formatCoordinates(selectedVessel.currentCoords)} ·{' '}
            {selectedVessel.originPort} → {selectedVessel.destinationPort}
          </p>
        </div>
      )}

      {/* Top-Left Basemap Attribution Pill */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-2">
        <div className="mrd-map-glass flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-slate-100 shadow">
          <Layers className="h-3.5 w-3.5 text-sky-400" />
          <span>{basemapTitle}</span>
        </div>
        {offlineFallback && (
          <span className="rounded-lg bg-amber-500/20 px-2 py-1 text-[10px] font-semibold text-amber-200 backdrop-blur">
            Offline Vector Mode
          </span>
        )}
      </div>

      {/* Quick Fleet Fit, Port Focus Chips & Full Map Toggle (Top-Right on Map) */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
        <button
          type="button"
          data-testid="map-fit-all-fleet"
          onClick={fitAllFleet}
          className="mrd-map-glass font-mono-tabular flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[10.5px] font-semibold text-emerald-300 transition hover:border-emerald-400/70 hover:text-white"
          title="Fit all global ports and fleet vessels inside map viewport"
        >
          <Globe className="h-3 w-3" />
          <span>All Fleet ({vessels.length})</span>
        </button>

        <div className="hidden items-center gap-1.5 md:flex">
          {['NLRTM', 'SGSIN', 'IDJKT'].map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => focusPort(code)}
              className="mrd-map-glass font-mono-tabular flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-medium text-slate-200 transition hover:border-sky-400/60 hover:text-white"
              title={`Fly to ${code} terminal`}
            >
              <Anchor className="h-3 w-3 text-sky-400" />
              {code}
            </button>
          ))}
        </div>

        <Magnet>
          <button
            type="button"
            data-testid="map-fullscreen-toggle"
            onClick={() => setIsFullscreen((prev) => !prev)}
            title={isFullscreen ? 'Exit Fullscreen Map' : 'Expand Full Global Map'}
            className="mrd-map-glass flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-semibold text-slate-100 transition hover:border-[#4B7BF5] hover:text-white"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5 text-sky-400" />
                <span className="hidden sm:inline">Exit Full</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5 text-sky-400" />
                <span className="hidden sm:inline">Full Map</span>
              </>
            )}
          </button>
        </Magnet>
      </div>

      {/* Floating Selected Vessel Card (Hybrid Mode: top-left below attribution on mobile, lower-left above HUD on desktop) */}
      {variant === 'hybrid' && (
        <div className="mrd-map-glass absolute top-12 left-3 z-10 max-w-[260px] rounded-xl px-3 py-2 text-white shadow-xl sm:top-auto sm:bottom-14 sm:px-3.5 sm:py-2.5">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                selectedVessel.status === 'reefer_alert'
                  ? 'bg-rose-400'
                  : selectedVessel.status === 'delayed'
                    ? 'bg-amber-400'
                    : 'bg-emerald-400'
              }`}
            />
            <span className="truncate text-[12px] font-semibold sm:text-[12.5px]">
              {selectedVessel.name}
            </span>
          </div>
          <div className="mt-0.5 text-[10.5px] text-slate-300 sm:mt-1 sm:text-[11px]">
            <DecryptedText
              text={`${formatCoordinates(selectedVessel.currentCoords)} · HDG ${selectedVessel.liveHeadingDeg}°`}
            />
          </div>
          <div className="font-mono-tabular mt-0.5 flex items-center gap-1.5 text-[10.5px] sm:mt-1 sm:text-[11px]">
            <span className="text-slate-200">{selectedVessel.sogKnots.toFixed(1)} kn</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-200">TEU {teuPct}%</span>
            <span className="text-slate-500">·</span>
            <span
              className={
                selectedVessel.status === 'reefer_alert'
                  ? 'font-semibold text-rose-400'
                  : selectedVessel.status === 'delayed'
                    ? 'font-semibold text-amber-400'
                    : selectedVessel.status === 'empty_loading'
                      ? 'font-semibold text-cyan-300'
                      : 'font-semibold text-emerald-400'
              }
            >
              {selectedVessel.status === 'reefer_alert'
                ? 'Reefer Alert'
                : selectedVessel.status === 'delayed'
                  ? 'Delayed'
                  : selectedVessel.status === 'empty_loading' && selectedVessel.autoLoadingProgress
                    ? `Auto-Loading ${selectedVessel.autoLoadingProgress.loaded}/${selectedVessel.autoLoadingProgress.target}`
                    : selectedVessel.status === 'at_berth'
                      ? 'At Berth'
                      : 'On Time'}
            </span>
          </div>
        </div>
      )}

      {/* Bottom-Right Floating Approach Timeline Card (Split Mode — elevated above attribution) */}
      {variant === 'split' && (
        <div className="mrd-map-glass absolute right-4 bottom-9 z-10 w-[308px] rounded-2xl p-4 text-white shadow-2xl">
          <div className="flex items-center justify-between gap-2">
            <h4 className="truncate text-[14px] font-semibold">{selectedVessel.name}</h4>
            <span className="font-mono-tabular rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-200">
              {selectedVessel.originPort} → {selectedVessel.destinationPort}
            </span>
          </div>
          <p className="mt-0.5 text-[11.5px] font-medium text-emerald-400">
            {selectedVessel.approachLabel}
          </p>

          <div className="mt-3.5 space-y-2.5 border-l border-white/15 pl-3">
            {selectedVessel.approachEvents.map((ev, idx) => (
              <div key={idx} className="relative">
                <span
                  className={`absolute -left-[17px] top-1 h-2.5 w-2.5 rounded-full border-2 border-[#0B111E] ${
                    ev.tone === 'emerald'
                      ? 'bg-emerald-400'
                      : ev.tone === 'cobalt'
                        ? 'bg-[#4B7BF5]'
                        : 'bg-slate-400'
                  }`}
                />
                <p className="text-[11.5px] font-medium text-slate-100">{ev.title}</p>
                <p className="font-mono-tabular text-[10px] text-slate-400">{ev.timestamp}</p>
              </div>
            ))}
          </div>

          {/* Interactive Voyage Replay Scrubber */}
          <div className="mt-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-300">
              <span className="shrink-0 font-semibold tracking-wider uppercase">Voyage Replay</span>
              <span className="font-mono-tabular whitespace-nowrap font-bold text-sky-300">
                {Math.round(selectedVessel.progress * 100)}% ·{' '}
                {formatCoordinates(selectedVessel.currentCoords)}
              </span>
            </div>
            <input
              type="range"
              min={4}
              max={96}
              value={Math.round(selectedVessel.progress * 100)}
              aria-label="Scrub vessel voyage position"
              onChange={(e) => {
                const nextPct = Number(e.target.value) / 100;
                scrubVesselProgress(selectedVessel.id, nextPct);
                const nextPos = interpolateAlongWaypoints(selectedVessel.waypoints, nextPct).coords;
                mapRef.current?.easeTo({ center: nextPos, duration: 250 });
              }}
              className="mt-1.5 h-1.5 w-full cursor-pointer accent-[#4B7BF5]"
            />
          </div>

          <button
            type="button"
            onClick={() => setActiveNav('deck')}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-600/70 bg-[#1A2438] px-3 py-2 text-[12px] font-semibold text-white transition hover:border-[#4B7BF5] hover:bg-[#22304b]"
          >
            <span>Inspect Ship Deck &amp; Manifest</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Bottom-Left Map HUD Switcher — single non-wrapping bar even on 390px mobile */}
      <div className="mrd-map-glass absolute bottom-3 left-3 z-10 flex max-w-[calc(100%-24px)] flex-nowrap items-center gap-0.5 overflow-x-auto rounded-xl p-1 text-[10.5px] shadow-xl sm:gap-1 sm:text-[11px]">
        {basemapButtons.map((btn) => {
          const active = prefs.basemap === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => {
                setOfflineFallback(false);
                setBasemap(btn.id);
              }}
              className={`shrink-0 whitespace-nowrap rounded-lg px-2 py-1 font-medium transition sm:px-2.5 ${
                active
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {btn.label}
            </button>
          );
        })}

        <span className="mx-0.5 h-4 w-px shrink-0 bg-white/15" />

        <button
          type="button"
          onClick={toggleSeamarks}
          className={`shrink-0 whitespace-nowrap rounded-lg px-2 py-1 font-medium transition ${
            prefs.showSeamarks
              ? 'bg-sky-500/20 text-sky-300'
              : 'text-slate-400 hover:bg-white/10 hover:text-slate-200'
          }`}
        >
          SeaMarks
        </button>

        <button
          type="button"
          onClick={toggleWeatherOverlay}
          data-testid="map-weather-toggle"
          className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 font-medium transition ${
            showWeatherOverlay
              ? 'bg-amber-500/25 text-amber-300'
              : 'text-slate-400 hover:bg-white/10 hover:text-slate-200'
          }`}
        >
          <CloudRain className="h-3 w-3" />
          <span>Weather</span>
        </button>

        <button
          type="button"
          onClick={togglePitch3d}
          className={`font-mono-tabular shrink-0 whitespace-nowrap rounded-lg px-2 py-1 font-medium transition ${
            prefs.pitch3d
              ? 'bg-white text-slate-900 font-semibold'
              : 'text-slate-400 hover:bg-white/10 hover:text-slate-200'
          }`}
        >
          {prefs.pitch3d ? '3D 45°' : '3D Tilt'}
        </button>
      </div>
    </div>
  );
};
