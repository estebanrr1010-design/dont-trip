import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { AssetCategory, AssetDescriptor, AssetManifest } from '../types';

const BASE_URL = import.meta.env.BASE_URL;
const DRACO_DECODER_PATH = `${BASE_URL}draco/`;

/**
 * Resolves any public asset path cleanly under Vite's configured base (`/dont-trip/`),
 * guaranteeing zero 404s on GitHub Pages subpaths.
 */
export function resolveAssetUrl(relativePath: string): string {
  const cleaned = relativePath.replace(/^\/+/, '');
  return `${BASE_URL}${cleaned}`;
}

let manifestPromise: Promise<AssetManifest> | null = null;
let cachedManifest: AssetManifest | null = null;

export function loadAssetManifest(): Promise<AssetManifest> {
  if (cachedManifest) return Promise.resolve(cachedManifest);
  if (!manifestPromise) {
    manifestPromise = fetch(resolveAssetUrl('models/manifest.json'))
      .then((res) => {
        if (!res.ok) throw new Error('Manifest unavailable');
        return res.json() as Promise<AssetManifest>;
      })
      .then((data) => {
        cachedManifest = data;
        return data;
      })
      .catch(() => {
        const fallback: AssetManifest = {
          version: 1,
          source: 'https://huggingface.co/datasets/nvidia/simready-assets',
          dracoPath: 'draco/',
          assets: {},
        };
        cachedManifest = fallback;
        return fallback;
      });
  }
  return manifestPromise;
}

export function useAssetManifest(): AssetManifest | null {
  const [manifest, setManifest] = useState<AssetManifest | null>(cachedManifest);

  useEffect(() => {
    if (cachedManifest) {
      setManifest(cachedManifest);
      return;
    }
    let mounted = true;
    void loadAssetManifest().then((m) => {
      if (mounted) setManifest(m);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return manifest;
}

interface GLTFModelProps {
  descriptor: AssetDescriptor;
  dracoPath: string;
}

/**
 * Renders a DRACO-enabled GLB/GLTF model sourced from NVIDIA SimReady Assets
 * (or custom studio scans) with calibrated PBR shadow/environment settings.
 */
function CalibratedGLTFModel({ descriptor, dracoPath }: GLTFModelProps) {
  const url = resolveAssetUrl(descriptor.file);
  const gltf = useGLTF(url, dracoPath);

  const clonedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((node) => {
      if (node instanceof THREE.Mesh) {
        node.castShadow = true;
        node.receiveShadow = true;
        const materials = Array.isArray(node.material) ? node.material : [node.material];
        materials.forEach((mat) => {
          if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
            mat.envMapIntensity = descriptor.envMapIntensity ?? 1.1;
            if (descriptor.roughnessOverride !== undefined) {
              mat.roughness = descriptor.roughnessOverride;
            }
            if (descriptor.metalnessOverride !== undefined) {
              mat.metalness = descriptor.metalnessOverride;
            }
            mat.needsUpdate = true;
          }
        });
      }
    });
    return clone;
  }, [gltf.scene, descriptor]);

  const scale = descriptor.scale ?? 1;
  const rotation = descriptor.rotation ?? [0, 0, 0];
  const offset = descriptor.offset ?? [0, 0, 0];

  return (
    <primitive
      object={clonedScene}
      scale={scale}
      rotation={rotation}
      position={offset}
    />
  );
}

interface ErrorBoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ModelErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export interface AssetLoaderProps {
  category: AssetCategory;
  fallback: React.ReactNode;
}

/**
 * Modular AssetLoader: checks `public/models/manifest.json` for a mapped `.glb` asset
 * (decoded with local offline DRACO decoders). When no `.glb` is registered or loading
 * fails, seamlessly renders the calibrated procedural 3D fallback with zero 404 errors.
 */
export function AssetLoader({ category, fallback }: AssetLoaderProps) {
  const manifest = useAssetManifest();
  const descriptor = manifest?.assets?.[category];

  if (!descriptor) {
    return <>{fallback}</>;
  }

  const dracoPath = manifest.dracoPath
    ? resolveAssetUrl(manifest.dracoPath)
    : DRACO_DECODER_PATH;

  return (
    <ModelErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <CalibratedGLTFModel descriptor={descriptor} dracoPath={dracoPath} />
      </Suspense>
    </ModelErrorBoundary>
  );
}
