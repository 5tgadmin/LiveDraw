"""LiveDraw. Run with .venv/Scripts/python.exe app.py on Windows."""
from pathlib import Path
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from nicegui import ui
import uvicorn

ROOT = Path(__file__).resolve().parent
app = FastAPI(title="LiveDraw")
app.mount("/assets", StaticFiles(directory=ROOT / "assets"), name="assets")

@app.get("/health")
def health():
    import sys
    return {"app": "LiveDraw", "python": sys.version.split()[0]}

@ui.page("/")
def home():
    ui.add_head_html('<link rel="stylesheet" href="/assets/studio.css">')
    ui.add_body_html('<script type="module" src="/assets/studio.mjs"></script>')
    with ui.element("main").classes("studio"):
        with ui.element("header").classes("topbar"):
            with ui.element("div").classes("identity"):
                ui.label("✳").classes("mark")
                with ui.element("div"):
                    ui.label("LiveDraw").classes("brand")
                    ui.label("AIR DRAWING STUDIO").classes("eyebrow")
            ui.label("LOCAL SESSION").classes("local")
        with ui.element("section").classes("intro"):
            ui.label("WEBCAM WHITEBOARD").classes("eyebrow")
            ui.label("Draw in the air.").classes("heading")
            ui.label("Your hand is the pen. Your camera is the canvas.").classes("subtitle")
        with ui.element("div").classes("layout"):
            with ui.element("section").classes("work"):
                ui.html("""
<div class="panehead"><div class="panename"><span class="tile"></span> Camera canvas</div>
  <label class="camera-label"><span>Camera</span><select id="camera-choice" aria-label="Camera"><option value="">Default camera</option></select></label>
</div>
<div id="stage">
  <video id="camera" autoplay muted playsinline aria-label="Mirrored camera preview"></video>
  <canvas id="ink" width="1280" height="720" aria-label="Drawing canvas"></canvas>
  <canvas id="ghost" width="1280" height="720" aria-hidden="true"></canvas>
  <div id="empty">
    <div class="frame-icon" aria-hidden="true">✦</div><strong>Ready when you are</strong>
    <span>Start the camera to draw with your hand,<br>or try the canvas with your mouse.</span>
    <button id="start-overlay" type="button">Start camera</button>
  </div>
  <div id="live" hidden><i></i> LIVE</div>
  <div id="cursor" hidden></div>
  <div id="suggestion" hidden>
    <button id="snap" type="button">Snap to shape</button><button id="keep" type="button">Keep sketch</button>
  </div>
</div>
<div class="controls">
  <button id="start" class="primary" type="button">Start camera</button>
  <button id="demo" type="button">Mouse mode</button>
  <span class="separator"></span>
  <label class="ink-label">Ink <input id="colour" type="color" value="#7ef0d5" aria-label="Ink colour"></label>
  <button id="undo" type="button" disabled>Undo</button>
  <button id="clear" type="button" disabled>Clear</button>
</div>
<div class="statusline"><span id="signal" aria-hidden="true"></span><span id="status" role="status">Camera off. Nothing is recorded or uploaded.</span></div>
""", sanitize=False).classes("work-inner")
            with ui.element("aside").classes("guide"):
                ui.label("QUICK GUIDE").classes("eyebrow")
                ui.label("One hand, four moves").classes("guide-title")
                for i, title, note in [
                    ("01", "Move", "Point with your index finger and keep your thumb apart."),
                    ("02", "Draw", "Pinch thumb and index finger. Release to lift the pen."),
                    ("03", "Erase", "Hold up two fingers for half a second, then sweep."),
                    ("04", "Snap or keep", "Point at a choice and pinch to select. Ignore it to keep drawing."),
                ]:
                    with ui.element("div").classes("guide-row"):
                        ui.label(i).classes("guide-no")
                        with ui.element("div"):
                            ui.label(title).classes("guide-name")
                            ui.label(note).classes("guide-copy")
                ui.label("Works best with one hand, good light and a little space from the camera.").classes("tip")

ui.run_with(app, title="LiveDraw", dark=True)

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=9000, log_level="info", reload=False, workers=1)
