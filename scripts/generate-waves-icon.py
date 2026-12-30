"""Render the supplied reversed waves logo for the app drawer.

Requires rsvg-convert. Run from the repository root.
"""
from pathlib import Path
import subprocess
import tempfile
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets" / "waves-icon"
SVG = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVG)


def render(root, destination):
    root.set("width", "1024")
    root.set("height", "1024")
    with tempfile.NamedTemporaryFile(suffix=".svg") as svg:
        svg.write(ET.tostring(root, encoding="utf-8"))
        svg.flush()
        subprocess.run(["rsvg-convert", "-o", str(destination), svg.name], check=True)


source = ET.parse(ASSETS / "reversed.svg").getroot()
render(source, ASSETS / "app-icon.png")

# Android draws the background separately. Keep the lettering in its safe zone.
for rect in source.findall(f"{{{SVG}}}rect"):
    source.remove(rect)
source.set("viewBox", "-1122 -1122 6602 6602")
render(source, ASSETS / "adaptive-foreground.png")
