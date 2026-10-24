import sys
from pathlib import Path
from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

PORT = 8089
if "--port" in sys.argv:
    PORT = int(sys.argv[sys.argv.index("--port") + 1])

# _MEIPASS = dossier temporaire d'extraction PyInstaller
BASE_DIR = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
DIST = BASE_DIR / "dist"

app = FastAPI()

@app.get("/health")
def health():
    return {"status": "ok"}

# Sert les assets buildés
if (DIST / "assets").exists():
    app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")

# SPA fallback : tout ce qui n'est pas un fichier → index.html
@app.get("/{full_path:path}")
async def spa(full_path: str):
    if full_path:
        f = DIST / full_path
        if f.is_file():
            return FileResponse(str(f))
    return FileResponse(str(DIST / "index.html"))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=PORT, log_level="info")