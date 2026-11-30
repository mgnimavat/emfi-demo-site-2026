import { geoEquirectangular, geoPath } from 'd3-geo';
import {
  CanvasTexture, LinearFilter, Mesh, OrthographicCamera, Scene, ShaderMaterial,
  SphereGeometry, WebGLRenderer,
} from 'three';
import {
  settlementGlobeBounds, settlementGlobeGrid, type SettlementGlobeView,
} from '@/lib/settlement-map-projection';
import type { GeometryCollection, MultiPolygon } from 'geojson';

type Paint = {
  land: string;
  market: string;
  border: string;
  grid: string;
};

const atlasWidth = 4096;
const radiansPerDegree = Math.PI / 180;
const highDensityFrameEdge = 840;
const reducedFrameEdge = 640;
const frameTimingSamples = 24;
const slowFrameInterval = 1000 / 42;

export const createSettlementGlobeRenderer = (
  canvas: HTMLCanvasElement,
  land: GeometryCollection,
  markets: readonly { geometry: MultiPolygon; small: boolean }[],
  paint: Paint
) => {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, depth: false, stencil: false, antialias: false });
  } catch {
    return null;
  }

  const atlas = document.createElement('canvas');
  const textureWidth = Math.min(atlasWidth, renderer.capabilities.maxTextureSize);
  atlas.width = textureWidth;
  atlas.height = textureWidth / 2;
  const context = atlas.getContext('2d');
  if (!context) {
    renderer.dispose();
    return null;
  }

  const strokeScale = textureWidth / 2048;
  const projection = geoEquirectangular()
    .scale(textureWidth / (2 * Math.PI))
    .translate([atlas.width / 2, atlas.height / 2])
    .precision(.35);
  const path = geoPath(projection, context);

  context.lineWidth = strokeScale;
  context.strokeStyle = paint.grid;
  context.setLineDash([2 * strokeScale, 5 * strokeScale]);
  context.beginPath();
  path(settlementGlobeGrid);
  context.stroke();
  context.setLineDash([]);

  context.lineWidth = 1.15 * strokeScale;
  context.fillStyle = paint.land;
  context.strokeStyle = paint.border;
  context.beginPath();
  path(land);
  context.fill();
  context.stroke();

  context.fillStyle = paint.market;
  for (const market of markets) {
    context.lineWidth = (market.small ? .9 : 1.15) * strokeScale;
    context.strokeStyle = market.small ? paint.market : paint.border;
    context.beginPath();
    path(market.geometry);
    context.fill();
    context.stroke();
  }

  const mapTexture = new CanvasTexture(atlas);
  mapTexture.generateMipmaps = false;
  mapTexture.minFilter = LinearFilter;
  mapTexture.premultiplyAlpha = true;
  const material = new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { mapTexture: { value: mapTexture } },
    vertexShader: `
      varying vec2 mapUv;

      void main() {
        mapUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D mapTexture;
      varying vec2 mapUv;

      void main() {
        vec4 color = texture2D(mapTexture, mapUv);
        if (color.a == 0.0) discard;
        gl_FragColor = color;
      }
    `,
  });
  const globeRadius = 2 * settlementGlobeBounds.radius / settlementGlobeBounds.size;
  const geometry = new SphereGeometry(globeRadius, 64, 32);
  geometry.rotateY(-Math.PI / 2);
  const globe = new Mesh(geometry, material);
  const scene = new Scene();
  scene.add(globe);
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 4);
  camera.position.z = 2;

  let viewport = { width: canvas.width, height: canvas.height, pixelRatio: 1 };
  let reduceResolution = false;
  let previousFrameTime = 0;
  let sampleCount = 0;
  let sampleDuration = 0;

  const resizeBuffer = () => {
    const { width, height, pixelRatio } = viewport;
    const longestSide = Math.max(width, height);
    const densityLimit = reduceResolution ? reducedFrameEdge / longestSide : Math.max(1, highDensityFrameEdge / longestSide);
    renderer.setDrawingBufferSize(width, height, Math.min(pixelRatio, densityLimit));
  };

  const measureFramePacing = () => {
    if (reduceResolution || Math.max(canvas.width, canvas.height) <= reducedFrameEdge) return;
    const now = performance.now();
    const elapsed = now - previousFrameTime;
    previousFrameTime = now;

    if (elapsed > 100) {
      sampleCount = 0;
      sampleDuration = 0;
      return;
    }

    sampleCount++;
    sampleDuration += elapsed;
    if (sampleCount < frameTimingSamples) return;

    if (sampleDuration / sampleCount > slowFrameInterval) {
      reduceResolution = true;
      resizeBuffer();
    }
    sampleCount = 0;
    sampleDuration = 0;
  };

  return {
    resize(width: number, height: number, pixelRatio: number) {
      viewport = { width, height, pixelRatio };
      resizeBuffer();
    },
    draw(view: SettlementGlobeView) {
      measureFramePacing();
      globe.rotation.set(view.latitude * radiansPerDegree, -view.longitude * radiansPerDegree, 0);
      renderer.render(scene, camera);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      mapTexture.dispose();
      renderer.dispose();
    },
  };
};
