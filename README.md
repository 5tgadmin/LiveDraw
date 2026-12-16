# LiveDraw

A local webcam whiteboard that lets you draw with your hand. LiveDraw uses FastAPI and NiceGUI on Python 3.14, with MediaPipe hand tracking in the browser.

## Quick start on Windows

Install [uv](https://docs.astral.sh/uv/getting-started/installation/) and use a recent version of Microsoft Edge or Google Chrome. From the repository folder, run:

```powershell
uv sync --locked --python 3.14
.\.venv\Scripts\python.exe setup_assets.py
.\Start-LiveDraw.cmd
```

Open [http://127.0.0.1:9000/](http://127.0.0.1:9000/) and keep the terminal open. Press **Ctrl+C** to stop the server. Click **Start camera** and allow camera access, or use **Mouse mode** without the camera. Setup downloads the pinned MediaPipe runtime and model. The app doesn't need an internet connection after setup.

## Controls

| Action | How |
| --- | --- |
| Move without drawing | Point with your index finger and keep your thumb apart. |
| Draw | Pinch your thumb and index finger, move, then release. Straight strokes use their two endpoints and deliberate curves are smoothed as you draw. |
| Erase | Hold a two-finger V for half a second, then sweep over the ink. Lower a finger to stop erasing. |
| Snap or keep | When a shape is suggested, click the button or point at it and pinch. Starting a new stroke keeps your previous stroke. |
| Mouse mode | Drag to draw; Shift-drag or right-drag to erase. |
| Undo or clear | Clear can be undone. A page reload clears the sketch. |

Keep your whole hand in view and use even lighting. If the webcam is busy, close the app using it or select another camera.

## Privacy

LiveDraw binds to the loopback interface only. The page requests permission only when you start the camera, processes video locally in the browser, and releases the camera when you stop it. It doesn't request a microphone, record or upload video, or save drawings to disk. Don't expose the development server to a network; it does not have user authentication.

## Tests

Install Node.js 22 or newer, then run:

```powershell
node --test tests/gestures.test.mjs tests/ink.test.mjs
```

With LiveDraw running, the browser smoke test takes the installed Edge or Chrome executable path as its only argument. It uses a fake webcam and an ignored browser profile.

```powershell
node tests/browser-smoke.mjs "C:\Program Files\Google\Chrome\Application\chrome.exe"
```

## Third-party assets

`setup_assets.py` downloads the [MediaPipe Tasks Vision runtime](https://www.npmjs.com/package/@mediapipe/tasks-vision) and the [Hand Landmarker model](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker). The downloaded runtime and model are not committed to this repository; consult upstream for their terms.
