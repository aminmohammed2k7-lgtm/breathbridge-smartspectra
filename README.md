# NefasTide

NefasTide is a desktop companion for mindful breathing, for adults 18 and older. It speaks and shows captions in English, Amharic, and Afaan Oromo. It is an everyday calm and accessibility tool.

![Guided breathing tide](screenshots/tide-guiding.png)

There are three modes:

| Mode | Camera | Network | What it does |
| --- | --- | --- | --- |
| **Sample Replay Mode** | Never opens | Works offline, no API key | Plays a recorded breathing, pulse, and rhythm sample so the tide, stability pills, language switch, and audio pacer can be tried at once. The screen says Sample Replay Mode. |
| **Live SDK mode** | Opens only after you confirm you are 18 or older and agree | Internet is required, only to validate the Presage API key and count credits | `@smartspectra/node-sdk` v3.5.0 reads supported signals on-device. Frames are not saved or uploaded. |
| **Camera-free timer** | Never opens | Works offline | A Web Audio tide starts from a gentle pace, or from three breaths you mark yourself, then eases toward 6 breaths a minute. Those paces are guides you chose, not camera readings. |

Live SDK mode does not work offline. If the network drops during Presage's key check, NefasTide says so, tears the old session down, and starts a new one when the check returns. It does not invent readings. A low frame rate that ends the SDK session (error 14) is different: that session is finished, and NefasTide does not restart it on its own.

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

Put your Presage key in `.env` as `SMARTSPECTRA_API_KEY`, or paste it in Settings. Confirm you are 18 or older, agree to the camera, then choose Live companion. Pulse waits 12 seconds, breathing rate waits 30 seconds, and rhythm variation waits 60 seconds. Each pill counts that wait down. Talking, or an unstable signal, hides the number.

## Setup

Requires Node.js 20 or newer. The desktop shell uses Electron 33.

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

- `npm start` opens the Electron window and starts this app's own server on 127.0.0.1. It does not attach to whatever else might already be listening on port 8080. Closing the window stops that server, including on Windows.
- `npm test` runs the pacer, stability gate, and language unit tests. It needs no API key and no camera.
- `npm run dev` serves the same companion on 127.0.0.1:8080 for the camera-free timer.

You can also paste the API key in Settings. It stays on this device. Leave "Remember the key on this device" off if you do not want it stored. Delete local preferences removes the remembered key, language, speech, sound, and camera choice.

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
- rhythm variation (HRV) 50

Pulse and rhythm variation update on their own, whenever each one is stable. They do not have to be stable in the same frame as breathing. HRV in particular arrives slowly, so tying the tide to all three made the guide flicker and, in breathing-only mode, never lock.

The tide locks from the breathing signal alone, and only after several peak-to-peak intervals agree. One interval is not enough. The period is the gap on the upper trace, so a constant pipeline delay does not lengthen it. Until then you see a real settling countdown (30 seconds) and the words "Settling". The countdown ending does not unlock the tide by itself. Poor light or a low frame rate never becomes a fake reading.

`checkDeviceReadiness()` is shown as Ready, Limited, Blocked, or Inconclusive. Blocked and Inconclusive leave the camera off.

Positioning cues come from `validationStatus(code, timestampUs, hint)` and are spoken, with captions, in the language you picked.

## Camera-free timer

Press Space to start or pause a gentle tide. Or choose Match my breath first and press Space at the top of three easy breaths. The guide then eases toward six breaths a minute. Esc ends the session. In live mode, Esc turns the camera off immediately.

## Keyboard and captions

- Space pauses or resumes. On the home screen it starts the camera-free tide. While marking breaths, Space records the next breath.
- M mutes or unmutes the chime.
- Esc stops the camera at once and ends the session. On the home screen it closes Settings.
- Enter activates the focused control. Tab moves through the language switch, the 18+ confirmation, the camera agreement, and every action.
- Captions stay on even if this device has no Amharic or Oromo voice. Speech uses the device speech engine (Web Speech API), not a cloud model. Phase changes are also announced with a polite live region.
- Tide sound is synthesized in the browser with the Web Audio API. Turn it off with Tide sound or with M. During Sample Replay Mode the chime and spoken in and out cues run when speech is left on, so the pacer works with your eyes closed.
- Motion that is only decoration stops when the system asks for reduced motion. The tide level still follows the breath.

![Amharic](screenshots/amharic.png)

## Consent and data handling

1. 18+ and explicit opt-in. The start screen shows an 18+ adult wellness notice. The camera stays off until you confirm you are 18 or older and agree for this session. Neither choice is remembered. Esc turns the camera off immediately. Sample Replay Mode does not open the camera and does not need a key.
2. On-device frames. Video frames are processed on this device. They are not saved and not uploaded. An optional low-resolution preview, if the SDK emits one, is shown in memory only and is never written to disk.
3. No breath or pulse history. Breath, pulse, and rhythm numbers are not stored. Delete local preferences clears language, speech, sound, camera choice, and any remembered API key.
4. Online key check. Live SDK mode needs internet solely to validate the Presage API key and count credits. It is not an offline live-sensing mode. The camera-free timer and Sample Replay Mode work with no network. If the periodic key check drops, NefasTide says it is reconnecting and pauses new readings until a new session is running.
5. Usage telemetry is off (`enableTelemetry: false`). Live mode still makes Presage API calls to check the key and count credits. Turning telemetry off does not stop those calls. Sample Replay Mode and the camera-free timer do not make them.
6. Cues are written in this app and spoken on this device. No outside service writes them.

Closing the window calls `destroy()`. If that method is missing, shutdown falls back to `stop()` with a short timeout so the window can close instead of waiting forever.

<details>
<summary>End-user terms</summary>

The Presage developer terms govern this companion. Presage gives no warranty for it and accepts no liability for it. Do not reverse engineer the SDK. This companion is not for health decisions. Support goes to the developer.

</details>

## How judges can test

1. Sample Replay Mode. No camera and no API key. The tide, stability pills, language switch, and eyes-closed audio start immediately. The screen is labeled Sample Replay Mode.
2. Camera-free timer. Space starts a gentle tide. Match my breath uses three taps you choose. Nothing on that screen is a camera reading.
3. Live mode. Confirm you are 18 or older, agree to the camera, and add a Presage key in Settings. The desktop app opens the camera at 1280x720, 30 fps.
4. Language. Switch English, Amharic, and Afaan Oromo. Spoken in, hold, and out cues follow the language you picked, in Sample Replay Mode and in the camera-free timer.
5. Eyes closed. Leave Tide sound on. The inhale tone rises and the exhale tone falls. M mutes the sound. Phase chime is an optional turn cue in Settings.
6. Keyboard. Space pauses or resumes. M mutes. Esc stops the camera.
7. Signal rate. During a live session, Settings shows Signal rate. The main process counts metric arrivals over a rolling 3 second window, using a monotonic clock. It is not a guess. Below 15 per second, the existing slow-picture state is shown. Sample Replay Mode does not invent a rate.
8. Usage telemetry stays off (`enableTelemetry: false`). Live mode still makes Presage API calls to check the key and count credits. Closing the window calls `destroy()`.

## Live validation sessions

These rows are placeholders for real 90 second sessions. Do not treat them as results.

| Condition | Observed signal behavior | Tide behavior | Notes |
| --- | --- | --- | --- |
| Even diffuse daylight | to be recorded | to be recorded | to be recorded |
| Dim indoor light, breathing-only fallback | to be recorded | to be recorded | to be recorded |
| Talking, or an unstable signal left out | to be recorded | to be recorded | to be recorded |
| Camera covered, then Esc | to be recorded | to be recorded | to be recorded |

## Signal mapping

| SDK field | App behavior |
| --- | --- |
| `breathing.upperTrace` | Peak-to-peak gaps. The tide locks only after several intervals agree. |
| `breathing.lowerTrace` | Received on device. Not shown as a number. |
| `breathing.rate` | Shown only when stable is true and confidence is at least 45. Otherwise it stays on settling. |
| `cardio.pulseRate` | Shown only when stable is true and confidence is at least 40. Otherwise it stays on settling. |
| `cardio.hrv` | Shown only when stable is true and confidence is at least 50. Otherwise it stays on settling. |
| `ARTERIAL_PRESSURE_TRACE` (16) | Never requested. |

## Project layout

- `electron/main.mjs`: window, context isolation, IPC, and the local server the window loads
- `electron/preload.cjs`: desktop bridge on `window.nefastide`
- `electron/smartspectra-session.mjs`: SDK lifecycle, safe camera selection, no frame storage
- `src/pacer.mjs`: peak-to-peak period and guided tide
- `src/stability-gate.mjs`: confidence gates, readiness, camera choice, rejected metrics
- `src/signal-rate.mjs`: rolling metric arrival rate
- `src/vital-gate.mjs`: per-signal warm-up and talking hide
- `src/i18n.mjs`: English, Amharic, and Afaan Oromo copy
- `src/components/nefastide/`: the companion interface

## License

[MIT](LICENSE)
