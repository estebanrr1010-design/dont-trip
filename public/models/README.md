# 3D Model Assets (`public/models/`)

"Don't Trip" integrates with external `.glb` / `.gltf` models sourced from the
[NVIDIA SimReady Assets](https://huggingface.co/datasets/nvidia/simready-assets) library
(and web-ready GLB conversions such as `codepawl/simready-glb`), decoded locally with
the bundled DRACO decoders in `public/draco/`.

## How to Drop In Custom `.glb` Models

1. Place any DRACO-compressed or standard `.glb` file in `public/models/` (for example,
   `public/models/headphones.glb` or `public/models/camera.glb`).
2. Register the file in `public/models/manifest.json` under `"assets"`, keyed by its
   asset category slug:

```json
{
  "version": 1,
  "source": "https://huggingface.co/datasets/nvidia/simready-assets",
  "dracoPath": "draco/",
  "assets": {
    "headphones": {
      "file": "models/headphones.glb",
      "scale": 0.42,
      "rotation": [0, 0.3, 0],
      "offset": [0, 0, 0],
      "envMapIntensity": 1.15
    }
  }
}
```

Supported category slugs:
`suitcase`, `passport`, `headphones`, `laptop`, `camera`, `shoes`, `apparel`,
`toiletries`, `sunglasses`, `charger`, `bottle`, `book`, `watch`, `token`.

Any category not listed in `manifest.json` automatically renders its calibrated
procedural PBR fallback mesh without network 404 requests. All paths are automatically
resolved relative to `import.meta.env.BASE_URL` for GitHub Pages compatibility.
