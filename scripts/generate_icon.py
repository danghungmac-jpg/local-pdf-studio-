from pathlib import Path
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parents[1]
build = root / "build"
build.mkdir(exist_ok=True)

size = 512
image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
draw = ImageDraw.Draw(image)

# Windows-first coral tile with a layered-document mark. The offset back page
# communicates batch processing while the front page remains clear at 16 px.
draw.rounded_rectangle((28, 28, 484, 484), radius=116, fill="#EF594A")
draw.rounded_rectangle((118, 98, 345, 376), radius=34, fill="#FF9A8F")
draw.rounded_rectangle((157, 126, 394, 414), radius=35, fill="#FFFDFB")
draw.polygon(((305, 126), (394, 215), (305, 215)), fill="#FFD2CC")

# Two clean workflow lines and a finishing status dot.
draw.rounded_rectangle((204, 252, 344, 275), radius=11, fill="#EF594A")
draw.rounded_rectangle((204, 307, 315, 330), radius=11, fill="#EF594A")
draw.ellipse((327, 298, 359, 330), fill="#36A366")

image.save(build / "icon.png")
image.save(build / "icon.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
