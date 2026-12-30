"""Render seamless gradient frames from the supplied waves SVG.

Requires rsvg-convert. Run from the repository root.
"""
from pathlib import Path
import base64
import copy
import math
import subprocess
import tempfile
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets" / "waves-gradient"
SVG = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVG)
source = ET.parse(ASSETS / "source.svg").getroot()
if source.find(f".//{{{SVG}}}mask") is None:
    raise ValueError("The source SVG must contain the wordmark mask")

for frame in range(6):
    root = copy.deepcopy(source)
    root.set("viewBox", "0 1600 4358 1060")
    root.set("width", "1400")
    root.set("height", "340")
    # Move the original gradients together, keeping their colors and stops intact.
    offset = 1100 * math.sin(frame * math.tau / 6)
    for gradient in root.iter():
        if gradient.tag == f"{{{SVG}}}linearGradient":
            for attribute in ("x1", "x2"):
                gradient.set(attribute, str(float(gradient.get(attribute)) + offset))
        elif gradient.tag == f"{{{SVG}}}radialGradient":
            gradient.set("cx", str(float(gradient.get("cx")) + offset))
    with tempfile.NamedTemporaryFile(suffix=".svg") as svg_file:
        svg_file.write(ET.tostring(root, encoding="utf-8"))
        svg_file.flush()
        subprocess.run(["rsvg-convert", "-o", str(ASSETS / f"frame-{frame}.png"), svg_file.name], check=True)

# The OS splash is static. Match it to the first animated frame.
image = base64.b64encode((ASSETS / "frame-0.png").read_bytes()).decode("ascii")
native = ET.Element(f"{{{SVG}}}svg", {"viewBox": "0 0 1024 1024", "width": "1024", "height": "1024"})
ET.SubElement(native, f"{{{SVG}}}image", {
    "x": "102", "y": "412.5", "width": "820", "height": "199",
    "href": f"data:image/png;base64,{image}",
})
with tempfile.NamedTemporaryFile(suffix=".svg") as svg_file:
    svg_file.write(ET.tostring(native, encoding="utf-8"))
    svg_file.flush()
    subprocess.run(["rsvg-convert", "-o", str(ASSETS / "native-splash.png"), svg_file.name], check=True)
