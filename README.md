# NefasTide

NefasTide is a desktop companion for mindful breathing, for adults 18 and older. It speaks and shows captions in English, Amharic, and Afaan Oromo. It is an everyday calm and accessibility tool. The app is NefasTide.

Everyday wellbeing experience only. Not cleared for medical diagnosis, treatment, or clinical decision-making.

Try the breath clock with no install: [Sample Replay on GitHub Pages](https://aminmohammed2k7-lgtm.github.io/nefastide-smartspectra/). That page is the recorded sample only. Live camera sensing runs in the Electron app on this computer, not in the browser. Do not treat the replay page as a camera session.

![Guided breathing tide](screenshots/tide-guiding.png)

There are three modes:

| Mode | Camera | Network | What it does |
| --- | --- | --- | --- |
| **Sample Replay Mode** | Never opens | Works offline, no API key | Plays a recorded breathing, pulse, and rhythm sample so the tide, stability pills, language switch, and audio pacer can be tried at once. The screen says Sample Replay Mode. |
| **Live SDK mode** | Opens only after you confirm you are 18 or older and agree | Internet is required, only to validate the Presage API key and count credits | `@smartspectra/node-sdk` v3.5.0 reads supported signals on-device. Frames are not saved or uploaded. |
| **Camera-free timer** | Never opens | Works offline | A Web Audio tide starts from a gentle pace, or from three breaths you mark yourself, then eases toward 6 breaths a minute. Those paces are guides you chose, not camera readings. |

Live SDK mode does not work offline. If the network drops during Presage's key check, NefasTide says so, tears the old session down, and starts a new one when the check returns. It does not invent readings. A low frame rate that ends the SDK session (error 14, `kSustainedLowFrameRate`) is different: that session is finished, and NefasTide does not restart it on its own. The only way back is the Try the camera again button. Esc calls `stopAsync()` and then `destroy()`, each with a short timeout so the camera is released in under a second.

## Quick start

Two judge paths. Both start from this folder.

**Replay, no camera and no key**

```bash
npm install
npm start
```

Choose Sample Replay Mode. The badge stays on the screen the whole time that sample is showing. No Presage key and no camera.

**Live camera**

```bash
cp .env.example .env
```

Put your Presage key in `.env` as `SMARTSPECTRA_API_KEY`, or paste it in Settings. Confirm you are 18 or older, agree to the camera, then choose Live companion. Pulse waits 12 seconds, breathing rate waits 30 seconds, and heart rhythm variation (HRV) waits 60 seconds. During that wait the pill says Warming up, not 0. Talking, or an unstable signal, hides the number.

## Setup

Desktop only. Node.js 20 or newer and Electron 33 on Windows, macOS, or Linux. This repo has no Android SDK target and no Xcode target. A browser page cannot load the native camera runtime.

One command opens the app after dependencies are installed: `npm start`. It builds the production bundle if needed, then opens Electron. Replay needs no API key. Live camera needs a blank-to-fill key in `.env`.

```bash
npm install
cp .env.example .env
# Put your Presage key in .env as SMARTSPECTRA_API_KEY, or paste it in Settings.
npm start
npm test
```

### Windows

Run `npm -v` before `npm install`. Current npm can skip dependency install scripts until you allow them. Electron's postinstall is what downloads the Electron binary, so if that download never starts, allow the electron install script when npm asks and run `npm install` again.

The window is Electron because the SmartSpectra SDK has to open the camera from a Node main process. A browser page cannot load that native runtime. The page only draws the tide and the captions. Measurements stay in the main process and reach the window over IPC, with context isolation on.

- `npm start` opens the Electron window and serves the built companion on 127.0.0.1. If a build is missing, it builds first. It does not attach to whatever else might already be listening. The page is the production bundle, so the window does not need `unsafe-eval`. Closing the window stops that server, including on Windows. On macOS, opening the app again from the dock starts a fresh server instead of reloading a port that already stopped.
- `npm test` runs the pacer, stability gate, and language unit tests. It needs no API key and no camera.
- `npm run dev` serves the same companion on 127.0.0.1:8080 for the camera-free timer, using the dev server.

You can also paste the API key in Settings. Remember the key stores it with the operating system encryption in the desktop app. It is not written into page storage. Leave "Remember the key on this device" off if you do not want it stored. Delete local preferences removes the encrypted key, language, speech, sound, and camera choice.

![Settings](screenshots/settings.png)

## Live SDK mode

The SDK is created in the Electron main process and streams to the window over IPC with `contextIsolation: true`.

```js
const sdk = new SmartSpectraSDK({
  apiKey,
  requestedMetrics: [...breathingMetrics, ...pulseAndHrv],
  enableTelemetry: false,
});
```

Requested signals are the supported breathing bundle, plus pulse and HRV:

- `breathing.upperTrace`
- `breathing.lowerTrace`
- `breathing.rate`
- `cardio.pulseRate`
- `cardio.hrv`

The SDK lists pulse (15), `ARTERIAL_PRESSURE_TRACE` (16), and HRV (17). NefasTide drops 16 and asks only for pulse and HRV.

These unavailable metrics are never requested, because they make `start()` fail with `CONFIGURATION_FAILED`:

- `BREATHING_AMPLITUDE`
- `APNEA`
- `RESPIRATORY_LINE_LENGTH`
- `BASELINE`
- `INHALE_EXHALE_RATIO`

If a key cannot start the pulse signals, NefasTide can retry breathing signals only. It will say so. It will not fill in missing numbers.

A readiness check uses the session that is already running. It does not construct a second SDK next to a live one.

### Cameras on Windows

`CameraSelection.front` and `CameraSelection.back` fail with `kInputUnavailable` on Windows. NefasTide discovers cameras with `SmartSpectraSDK.availableCameras()`, lets you pick one in Settings, and opens `CameraSelection.byId(id)` or `CameraSelection.default`.

### When a number appears

A live number is shown only when that signal is `stable === true` and confidence is at least:

- pulse 40
- breathing rate 45
- heart rhythm variation (HRV) 50

Pulse and heart rhythm variation (HRV) update on their own, whenever each one is stable. They do not have to be stable in the same frame as breathing. HRV in particular arrives slowly, so tying the tide to all three made the guide flicker and, in breathing-only mode, never lock.

The tide locks from the breathing signal alone, and only after several peak-to-peak intervals agree. One interval is not enough. The period is the gap on the upper trace, so a constant pipeline delay does not lengthen it. Until then you see a real settling countdown (30 seconds) and the words "Settling". The countdown ending does not unlock the tide by itself. Poor light or a low frame rate never becomes a fake reading. If a number was showing and that signal then sends nothing new for a few seconds, the pill turns grey and says it is not fresh.

`checkDeviceReadiness()` is shown as Ready, Limited, Blocked, or Inconclusive. A live session reports that same check, or the last real verdict. It never invents Ready. Blocked and Inconclusive leave the camera off.

Positioning cues come from `validationStatus(code, timestampUs, hint)` and are spoken, with captions, in the language you picked.

## Camera-free timer

Press Space to start or pause a gentle tide. Or choose Match my breath first and press Space at the top of three easy breaths. The guide then eases toward six breaths a minute. Esc ends the session. In live mode, Esc turns the camera off immediately.

## Keyboard and captions

- Space starts, pauses, or resumes. R toggles Sample Replay Mode. M toggles the eyes-closed status voice. L cycles language. Esc stops the camera.
- Enter activates the focused control. Tab moves through the language switch, the 18+ confirmation, the camera agreement, and every action.
- Captions stay on even if this device has no Amharic or Oromo voice. Speech uses the device speech engine (Web Speech API), not a cloud model. Phase changes are also announced with a polite live region.
- Tide sound is synthesized in the browser with the Web Audio API. The tone rises on the inhale, holds steady, then falls on the exhale. A short chime marks in, hold, and out. Spoken coach says those three cues when "Speak in, hold, and out" is on, so a full session works with your eyes closed. The audio pacer button mutes the tone. M toggles the eyes-closed status voice. It does not stop the spoken in, hold, and out words.
- Motion that is only decoration stops when the system asks for reduced motion. The tide level still follows the breath.

![Amharic](screenshots/amharic.png)

## Consent and data handling

NefasTide is a non-medical wellness tool for mindful breathing, for adults 18 and older. It is not for diagnosis or treatment. The same six points are on the consent screen before the camera can open.

| Topic | What NefasTide does |
| --- | --- |
| Camera frames | Processed in memory on this device. Not stored and not uploaded. The small preview stays in memory for the session and is dropped when the camera stops. |
| Presage network | `enableTelemetry: false` stops telemetry sessions and readiness reports. Authenticated TLS calls to Presage servers still run for the key check and for measurement processing. This is not an offline mode and it is not anonymous telemetry. See the [telemetry and privacy note](https://presagetech.com/docs/smartspectra-sdk/telemetry-and-privacy). |
| Local storage | Language, speech, tide sound, status voice, and camera choice live in page storage under `nefastide.prefs`. A remembered API key is encrypted by the desktop app and is not written into that entry. No breathing or pulse history is saved. |
| Retention and deletion | Delete local preferences clears page storage and the encrypted key in one step. There is no folder of saved frames. |
| SDK telemetry | The SDK is constructed with `enableTelemetry: false`. |
| Optional AI services | None. Cues are written in this app and spoken by the operating system Web Speech API. |

Live Camera and Sample Replay Mode stay separate. Sample Replay Mode never opens the camera and never needs a key. The header badge names the mode you are in.

Closing the window calls `destroy()`. If that method is missing, shutdown falls back to `stop()` with a short timeout so the window can close instead of waiting forever.

<details>
<summary>End-user terms</summary>

The Presage developer terms govern this companion. Presage gives no warranty for it and accepts no liability for it. Do not reverse engineer the SDK. This companion is not for diagnosis or treatment. Support goes to the developer.

</details>

## How Judges Can Test (2 Paths: Instant Sample Replay vs Live Camera)

Zero install: open [the browser replay](https://aminmohammed2k7-lgtm.github.io/nefastide-smartspectra/). It starts in Sample Replay Mode. The gold pin says SAMPLE REPLAY. A banner says to run Electron locally for live camera sensing. No API key and no native SDK download.

Path 1, Instant Sample Replay. On the desktop app, press Sample Replay Mode, or press R. No camera and no API key. The header says Sample Replay Mode in English, and the same idea in Amharic or Afaan Oromo. The pinned badge says SAMPLE REPLAY. For a few seconds the badge says "Center face in soft light" and the metric pills say Warming up instead of a number. Pulse is labeled Pulse 12s, breathing Breath 30s, and heart rhythm variation HRV RMSSD 60s. A later stretch shows Talking, then Hold still, and numbers stay hidden during those pauses. If a shown number then gets no fresh sample for a few seconds, that pill turns grey and says it is not fresh. Eyes-closed status cues, on by default, speak "Camera signal paused, holding steady pace." and "Breathing signal locked." They wait at least 2.5 seconds between repeated warnings. The audio pacer rises on the inhale, holds, and falls on the exhale, with spoken in, hold, and out cues. Those three parts come from one phase clock. M toggles the status voice. L cycles English, Amharic, and Afaan Oromo.

Path 2, Live Camera. Confirm you are 18 or older, agree to the camera, and add a Presage key in Settings. The header says Live Camera. The desktop app opens the camera at 1280x720, 30 fps. The same warm-up pills, framing pauses, and stale greying apply to the real sensor. Esc stops the camera at once. Close your eyes and follow the tone: it rises, holds, then falls. Spoken cues match those three parts when speech is left on.

Also:

- Space starts, pauses, or resumes. The shortcut bar at the bottom lists Space, R, M, and L.
- Spoken cues follow the language you picked, including "Center face in soft light" and "Breathing signal locked".
- If the system asks for reduced motion, the tide becomes a quiet progress bar. The level still follows the breath.
- Metric cadence is in Settings during a live session. It counts metric packets, not camera frames, and it is measured, not guessed. A slow picture is a separate note, from `frameSentThrough`, when camera frames fall below 25 per second. Telemetry stays off. Closing the window calls `destroy()`.

## Live validation sessions

These four rows need a real 90 second SmartSpectra camera session. They are still pending. This revision does not include a camera recording, so lock time, metric cadence, frame rate, and Esc stop time are not filled in. Do not treat blank cells as results. A live camera demo video has not been recorded. Screenshots of the 18+ consent gate and Sample Replay Mode are in this folder. A live camera lock screenshot is not, because no live session was captured.

| Condition | Observed signal behavior | Tide behavior | Notes |
| --- | --- | --- | --- |
| Even diffuse daylight | pending, not yet recorded | pending, not yet recorded | pending, not yet recorded |
| Dim indoor light, breathing-only fallback | pending, not yet recorded | pending, not yet recorded | pending, not yet recorded |
| Talking, or an unstable signal left out | pending, not yet recorded | pending, not yet recorded | pending, not yet recorded |
| Camera covered, then Esc | pending, not yet recorded | pending, not yet recorded | pending, not yet recorded |

![18+ consent gate](screenshots/consent-gate.png)

![Sample Replay Mode](screenshots/sample-replay.png)

A public DEV post for this repository was not found, so this file does not link one. Do not invent a submission URL.

## Signal mapping

| SDK field | App behavior |
| --- | --- |
| `breathing.upperTrace` | Peak-to-peak gaps. The tide locks only after several intervals agree. |
| `breathing.lowerTrace` | Received on device. Not shown as a number. |
| `breathing.rate` | Shown only when stable is true and confidence is at least 45. Otherwise it stays on settling. |
| `cardio.pulseRate` | Shown only when stable is true and confidence is at least 40. Otherwise it stays on settling. |
| `cardio.hrv` | Shown as heart rhythm variation (HRV) only when stable is true and confidence is at least 50. Otherwise it stays on settling. |
| `ARTERIAL_PRESSURE_TRACE` (16) | Never requested. |

## Project layout

- `electron/main.mjs`: window, context isolation, IPC, and the local server the window loads
- `electron/preload.cjs`: desktop bridge on `window.nefastide`, IPC channels `nefastide:*`
- `electron/smartspectra-session.mjs`: SDK lifecycle, safe camera selection, no frame storage
- `src/pacer.mjs`: peak-to-peak period and the inhale, hold, and exhale clock
- `src/stability-gate.mjs`: confidence gates, readiness, camera choice, rejected metrics
- `src/signal-rate.mjs`: metric cadence and camera frame rate, kept separate
- `src/vital-gate.mjs`: per-signal warm-up, talking hide, and staleness
- `src/i18n.mjs`: English, Amharic, and Afaan Oromo copy
- `src/components/nefastide/`: the companion interface

## License

[MIT](LICENSE)
