import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  setWorkerUrl,
} from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Crosshair } from 'lucide-react';
import { formatTemp } from '../../utils/weatherCodes';
import { Button } from '../common';
import WindCanvasOverlay from './WindCanvasOverlay';
import './WeatherMap2D.css';

if (typeof window !== 'undefined') {
  setWorkerUrl(maplibreWorkerUrl);
}

const OPENFREEMAP_STYLES = {
  dark: 'https://tiles.openfreemap.org/styles/dark',
  light: 'https://tiles.openfreemap.org/styles/positron',
};

// Lightweight inline fallback style using OpenStreetMap raster tiles if vector style fails
const FALLBACK_OSM_STYLE = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 19,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [
    {
      id: 'osm-basemap',
      type: 'raster',
      source: 'osm',
      paint: { 'raster-saturation': -0.65, 'raster-brightness-max': 0.85 },
    },
  ],
};

const RADAR_SOURCE_ID = 'atmos-radar-source';
const RADAR_LAYER_ID = 'atmos-radar-layer';
const GRID_SOURCE_ID = 'atmos-grid-source';
const TEMP_LAYER_ID = 'atmos-temp-heat';
const CLOUD_LAYER_ID = 'atmos-cloud-heat';
const POINT_LAYER_ID = 'atmos-grid-points';

/**
 * Interactive WebGL MapLibre GL Weather Map with:
 * - Theme-synced OpenFreeMap vector tiles (with OSM raster fallback)
 * - Zoom & compass NavigationControl + Center-on-City control
 * - Precipitation (RainViewer), Temperature, Cloud Cover, and Wind layers
 */
export default function WeatherMap2D({
  activeLocation,
  weather,
  theme = 'dark',
  unit = 'C',
  activeLayer = 'precip',
  radarTileUrl = '',
  gridData = null,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const initialThemeRef = useRef(theme);
  const usedFallbackRef = useRef(false);

  // Keep latest layer props in a ref so MapLibre event listeners never read stale closures
  const latestRef = useRef({ activeLayer, radarTileUrl, gridData });
  latestRef.current = { activeLayer, radarTileUrl, gridData };

  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState('');

  const syncWeatherLayers = useCallback((map) => {
    if (!map || !map.isStyleLoaded()) return;
    const {
      activeLayer: layerMode,
      radarTileUrl: tileUrl,
      gridData: grid,
    } = latestRef.current;

    // 1. RainViewer precipitation raster layer
    if (tileUrl) {
      const existingSource = map.getSource(RADAR_SOURCE_ID);
      if (existingSource) {
        existingSource.setTiles([tileUrl]);
      } else {
        map.addSource(RADAR_SOURCE_ID, {
          type: 'raster',
          tiles: [tileUrl],
          tileSize: 256,
          maxzoom: 7,
        });
      }

      if (!map.getLayer(RADAR_LAYER_ID)) {
        map.addLayer({
          id: RADAR_LAYER_ID,
          type: 'raster',
          source: RADAR_SOURCE_ID,
          paint: { 'raster-opacity': 0.72 },
        });
      }
      map.setLayoutProperty(
        RADAR_LAYER_ID,
        'visibility',
        layerMode === 'precip' ? 'visible' : 'none'
      );
    }

    // 2. Open-Meteo regional spatial grid GeoJSON layers
    const geoJson = grid?.geoJson || { type: 'FeatureCollection', features: [] };
    const existingGrid = map.getSource(GRID_SOURCE_ID);
    if (existingGrid) {
      existingGrid.setData(geoJson);
    } else {
      map.addSource(GRID_SOURCE_ID, {
        type: 'geojson',
        data: geoJson,
      });
    }

    if (!map.getLayer(TEMP_LAYER_ID)) {
      map.addLayer({
        id: TEMP_LAYER_ID,
        type: 'heatmap',
        source: GRID_SOURCE_ID,
        paint: {
          'heatmap-weight': ['get', 'tempWeight'],
          'heatmap-intensity': 1.15,
          'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 2, 52, 7, 130],
          'heatmap-opacity': 0.62,
          'heatmap-color': [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0,
            'rgba(100, 116, 139, 0)',
            0.25,
            'rgba(100, 116, 139, 0.55)',
            0.5,
            'rgba(116, 168, 137, 0.72)',
            0.75,
            'rgba(229, 169, 60, 0.85)',
            1,
            'rgba(224, 109, 83, 0.92)',
          ],
        },
      });
    }

    if (!map.getLayer(CLOUD_LAYER_ID)) {
      map.addLayer({
        id: CLOUD_LAYER_ID,
        type: 'heatmap',
        source: GRID_SOURCE_ID,
        paint: {
          'heatmap-weight': ['get', 'cloudWeight'],
          'heatmap-intensity': 1.15,
          'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 2, 54, 7, 136],
          'heatmap-opacity': 0.68,
          'heatmap-color': [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0,
            'rgba(154, 163, 173, 0)',
            0.35,
            'rgba(154, 163, 173, 0.35)',
            0.7,
            'rgba(216, 220, 224, 0.6)',
            1,
            'rgba(243, 241, 236, 0.85)',
          ],
        },
      });
    }

    if (!map.getLayer(POINT_LAYER_ID)) {
      map.addLayer({
        id: POINT_LAYER_ID,
        type: 'circle',
        source: GRID_SOURCE_ID,
        paint: {
          'circle-radius': 4,
          'circle-color': '#e5a93c',
          'circle-stroke-width': 1.2,
          'circle-stroke-color': '#090a0d',
          'circle-opacity': 0.88,
        },
      });
    }

    map.setLayoutProperty(
      TEMP_LAYER_ID,
      'visibility',
      layerMode === 'temp' ? 'visible' : 'none'
    );
    map.setLayoutProperty(
      CLOUD_LAYER_ID,
      'visibility',
      layerMode === 'clouds' ? 'visible' : 'none'
    );
    map.setLayoutProperty(
      POINT_LAYER_ID,
      'visibility',
      layerMode === 'temp' || layerMode === 'clouds' ? 'visible' : 'none'
    );
  }, []);

  // Initialize MapLibre instance once
  useEffect(() => {
    if (!containerRef.current) return undefined;

    let map;
    usedFallbackRef.current = false;

    try {
      map = new MapLibreMap({
        container: containerRef.current,
        style: OPENFREEMAP_STYLES[initialThemeRef.current] || OPENFREEMAP_STYLES.dark,
        center: [activeLocation.longitude, activeLocation.latitude],
        zoom: 5.2,
        maxZoom: 12,
        minZoom: 1.5,
      });

      map.addControl(new NavigationControl({ showCompass: true }), 'top-right');

      map.on('load', () => {
        setMapReady(true);
        syncWeatherLayers(map);
      });

      map.on('styledata', () => {
        if (map.isStyleLoaded()) {
          setMapReady(true);
          syncWeatherLayers(map);
        }
      });

      map.on('error', (evt) => {
        // If remote OpenFreeMap style failed to load, swap cleanly to inline OSM raster style
        const msg = evt?.error?.message || '';
        if (!usedFallbackRef.current && !map.isStyleLoaded() && msg) {
          usedFallbackRef.current = true;
          map.setStyle(FALLBACK_OSM_STYLE);
        }
      });

      mapRef.current = map;
    } catch (err) {
      setMapError(err?.message || 'WebGL map initialization failed.');
    }

    return () => {
      markerRef.current?.remove();
      markerRef.current = null;
      map?.remove();
      mapRef.current = null;
      setMapReady(false);
    };
    // Initialize map once on mount; updates handled below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncWeatherLayers]);

  // Update vector basemap only when theme actually changes after mount
  useEffect(() => {
    if (theme === initialThemeRef.current) return;
    initialThemeRef.current = theme;
    const map = mapRef.current;
    if (!map) return;
    usedFallbackRef.current = false;
    map.setStyle(OPENFREEMAP_STYLES[theme] || OPENFREEMAP_STYLES.dark);
  }, [theme]);

  // Smoothly fly to newly selected location & update station marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    map.flyTo({
      center: [activeLocation.longitude, activeLocation.latitude],
      zoom: 5.5,
      duration: 900,
    });

    markerRef.current?.remove();
    const el = document.createElement('div');
    el.className = 'atmos-map-station-pill tabular-nums';
    el.textContent = `${activeLocation.name} · ${formatTemp(weather?.current?.tempC, unit)}`;

    markerRef.current = new Marker({ element: el, anchor: 'bottom' })
      .setLngLat([activeLocation.longitude, activeLocation.latitude])
      .addTo(map);
  }, [activeLocation, weather?.current?.tempC, unit]);

  // Sync layers whenever activeLayer, radarTileUrl, or gridData updates
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    syncWeatherLayers(map);
  }, [mapReady, activeLayer, radarTileUrl, gridData, syncWeatherLayers]);

  const handleRecenter = () => {
    mapRef.current?.flyTo({
      center: [activeLocation.longitude, activeLocation.latitude],
      zoom: 5.5,
      duration: 700,
    });
  };

  if (mapError) {
    return (
      <div className="atmos-map-fallback">
        <p>{mapError}</p>
      </div>
    );
  }

  return (
    <div className="atmos-map-canvas-wrap">
      <div ref={containerRef} className="atmos-map-canvas" />

      <WindCanvasOverlay
        mapRef={mapRef}
        gridPoints={gridData?.points || []}
        active={mapReady && activeLayer === 'wind'}
      />

      <div className="atmos-map-recenter">
        <Button
          size="sm"
          variant="secondary"
          leftIcon={<Crosshair size={14} aria-hidden="true" />}
          onClick={handleRecenter}
        >
          Center on {activeLocation.name}
        </Button>
      </div>
    </div>
  );
}
