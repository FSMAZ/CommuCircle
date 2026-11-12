import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { LodLevel } from '../types';
import { lodUrl, type ManifestModel } from './asset-manifest';

export interface LoaderOptions {
  /** prepended to manifest URLs (CDN or Next.js basePath) */
  baseUrl?: string;
  retries?: number;
  retryDelayMs?: number;
  /** inject for tests / custom fetch pipelines */
  loader?: GLTFLoader;
}

export class AssetLoader {
  private loader: GLTFLoader;
  private baseUrl: string;
  private retries: number;
  private retryDelayMs: number;

  constructor(opts: LoaderOptions = {}) {
    this.loader = opts.loader ?? new GLTFLoader();
    this.baseUrl = (opts.baseUrl ?? '').replace(/\/$/, '');
    this.retries = opts.retries ?? 2;
    this.retryDelayMs = opts.retryDelayMs ?? 400;
  }

  resolveUrl(model: ManifestModel, lod: LodLevel): string { return this.baseUrl + lodUrl(model, lod); }

  async load(model: ManifestModel, lod: LodLevel): Promise<GLTF> {
    const url = this.resolveUrl(model, lod);
    let lastErr: unknown;
    for (let attempt = 0; attempt <= this.retries; attempt++) {
      try { return await this.loader.loadAsync(url); }
      catch (e) {
        lastErr = e;
        if (attempt < this.retries) await new Promise((r) => setTimeout(r, this.retryDelayMs * (attempt + 1)));
      }
    }
    throw new Error(`failed to load ${url}: ${(lastErr as Error)?.message ?? lastErr}`);
  }

  /** parse an already-fetched GLB (used by tests and by offline bundles) */
  parse(data: ArrayBuffer, path = ''): Promise<GLTF> {
    return new Promise((res, rej) => this.loader.parse(data, path, res, rej));
  }
}
