<div align="center">

[![Model Picker — Claude adjusts her sunglasses, Gemini wears a prism and Meta sends a llama down the runway](edit/lookbook.jpg)](https://github.com/cgutierr-zgz/t3-model-picker/releases/latest/download/model-picker-x.mp4)

# Model Picker

**How am I supposed to pick a model if I can’t see them walk?**

[Download the interactive show](https://github.com/cgutierr-zgz/t3-model-picker/releases/latest/download/model-picker.html) · [Watch the 14-second cut](https://github.com/cgutierr-zgz/t3-model-picker/releases/latest/download/model-picker-x.mp4) · [T3 Code fork](https://github.com/cgutierr-zgz/t3code/tree/feat/model-runway)

</div>

Seven looks. One runway. Zero benchmarks.

Claude wears couture. Gemini refracts the spotlight. Meta sent a llama in sunglasses. Somewhere along the way, the joke turned into a working model selector for [T3 Code](https://github.com/pingdotgg/t3code).

## Front row

Open the downloaded HTML file in a WebGL 2 browser. Everything runs locally, including the questionable hiring decisions. No API keys, account or install.

| Key | Action |
| --- | --- |
| ← → | Bring out the next look |
| Z | Inspect the stitching |
| Enter | Pick the model |
| Esc | Replay in the demo or close the T3 picker |

Click **SFX** for heels. The show uses camera flashes. Turn on reduced motion before opening to skip the flashes and walking animation.

## Yes, it actually picks models

The standalone demo has a fixed cast and a simulated confirmation. **The [fork](https://github.com/cgutierr-zgz/t3code/tree/feat/model-runway) uses your T3 Code catalog.** Click the orange icon next to the microphone and send controls. The runway opens directly, with one model in the spotlight. Click the counter to search by name, filter by provider or browse favorites. The scene warms up while the composer is idle and stops animating when closed.

Use the arrows to switch models. The runway draws from 24 outfits across six animated characters, plus one llama. New IDs get a palette and pattern derived from the slug. Silhouettes can repeat. Unknown brands keep their provider text without a borrowed logo. The star updates your T3 favorites. Drag the reasoning slider or use its arrow keys. Speed, permissions and other supported controls sit below it. Changes apply immediately. **Done** and **Esc** close the window and keep the selection. You still decide when to send the prompt.

Mini walks at 44% scale. Nano walks at 31%. The camera stays wide for the joke. Reasoning polishes the fabric, Ultracode adds a gold halo, Fast puts wings on the boots, Daybreak adds a colored visor and Full access clips a gold key to the outfit. Only controls available for the selected model appear. Changing an accessory never restarts the walk.

The sandbox receives the active model’s display name, slug, provider label, wardrobe number and visual cues for the current options. It sends navigation keys over a private message channel. T3 checks the choice against the current catalog and thread restrictions before calling its usual selection handler. The outfits never determine routing.

<details>
<summary><strong>Try the web / desktop fork</strong></summary>

With [Vite+ installed](https://github.com/pingdotgg/t3code/blob/main/docs/operations/00_development.md), run

```sh
git clone --depth 1 --branch feat/model-runway https://github.com/cgutierr-zgz/t3code.git
cd t3code
vp i
vp run dev:web
```

In a compatible T3 Code desktop app, open **View → Use Custom Frontend…** and paste the local URL. Only trust frontends whose code you have reviewed. For a separate web development instance, use `vp run dev` instead and open its pairing link. See [T3’s custom frontend guide](https://github.com/pingdotgg/t3code/blob/main/docs/user/custom-frontends.md).

Click the orange model button in the composer. Your available models depend on your configured providers. Native mobile clients are unchanged.

</details>

## Backstage

The show runs in Three.js. No prerecorded walk cycles. Heels land on fixed contact points while the hips turn, shoulders follow and the camera swings into the final pose.

| Department | What happens there |
| --- | --- |
| [Choreography](motion.js) | Crossed steps, planted heels and a pivot timed to the beat |
| [Beauty](beauty.js) | Two face meshes, animated eyelids and baked ambient occlusion |
| [Wardrobe](materials.js) | Woven normal maps, boot relief and a prism finish for Gemini |
| [Lighting](tools/bake.py) | A six-sided studio probe rendered in Blender with Eevee |
| [Casting](runway.js) | Maps catalog labels to costumes and leaves the actual model ID alone |
| [Director’s cut](edit/direct.js) | Live 3D shots, a staged composer, camera shutters and one very important bleat |

### Run the show from source

Use Node 22.12+ and npm.

```sh
git clone https://github.com/cgutierr-zgz/t3-model-picker.git
cd t3-model-picker
npm ci
npm run dev
```

- `npm run build && python3 edit/mix.py && node edit/encore.mjs` renders a 10.5-second cast demo to `dist/encore.mp4` with local Chrome and FFmpeg. This scripted lineup illustrates the effects independently of provider availability.
- `npm run build && node edit/portraits.mjs` renders 25 reference portraits into `dist/looks/` using local Chrome.
- `npm run build` writes one self-contained file to `dist/index.html`.
- `npm test` checks foot placement, face shading and browser controls with Google Chrome.
- `npm run spot` renders the 1080 × 1350 launch film with Chrome, FFmpeg and Python 3.
- `npm run capture` renders the [full silent runway](runway.mp4) at 900p24.
- `blender -b --factory-startup --python-exit-code 1 -P tools/bake.py` rebuilds the lighting assets. The baked files are included.

### Credits

Unofficial parody. T3 Code and the featured providers have no affiliation with this project. [Provider marks](marks/README.md) belong to their owners. The demo lineup is curated for the joke.

The human characters adapt the [MediaPipe canonical face](https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/modules/face_geometry/data/canonical_face_model.obj) under [Apache 2.0](assets/LICENSE-mediapipe.txt). The original OBJ is unchanged. The offline build includes the MediaPipe and [Three.js](assets/LICENSE-three.txt) notices. [Early Claude](concept/opus.png) and [Gemini](concept/flash.png) concepts, the soundtrack and animal sound were AI-generated.

<div align="center"><sub>High reasoning. Low poly.</sub></div>
