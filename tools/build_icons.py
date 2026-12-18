"""Generate js/decor-icons.js from line icons:
- Lucide (lucide-static, ISC License);
- IconOven (MIT), Lucide Lab (ISC), IconMind (MIT) and UIX Icons (MIT), via the
  Iconify API, for the pieces Lucide lacks (Santa hat, stocking, sack, handcuffs,
  pet bowl, owl, treasure chest, dragon, dinosaur…);
- a few drawn for this site (DRAWN), when no library has the piece.

Every SVG element is converted to a path string so the canvas renderer can
draw it with Path2D. Run from the repository root: python tools/build_icons.py
"""
import json
import pathlib
import re
import urllib.request
import xml.etree.ElementTree as ET

VERSION = "1.81.0"
ICONS = [
    "tree-pine", "star", "sparkles", "snowflake", "gift", "candy-cane", "bell",
    "wand-sparkles", "moon-star", "footprints", "paw-print", "bone", "heart",
    "zap", "shield", "rainbow", "cloud", "music", "mic-vocal", "crown",
    "angry", "frown", "cookie", "gem", "lollipop", "flower-2",
    # magic school
    "book-open", "book-marked", "scroll", "feather", "flask-round",
    # princesses and fairies
    "castle", "wand",
    # cops and robbers
    "siren", "fingerprint", "venetian-mask", "search", "key-round", "car-front",
    # birthday and invitation details
    "cake", "party-popper", "balloon", "calendar", "clock", "map-pin", "phone",
    # pirates, space, mermaids, knights, dinosaurs, pyjama party, disco
    "anchor", "compass", "skull", "map", "sword", "tree-palm", "rocket", "fish",
    "shell", "waves", "flag", "leaf", "bed", "disc-3",
    # doctors and nurses
    "stethoscope", "syringe", "bandage", "thermometer", "heart-pulse",
    "briefcase-medical", "ambulance",
    # thieves
    "flashlight", "lock-open",
    # get-well card
    "sun",
    # Halloween, Easter, Epiphany cake, Valentine, back to school, circus, garden, treats
    "ghost", "candy", "egg", "rabbit", "carrot", "sprout", "bean", "mail",
    "backpack", "pencil-ruler", "pencil", "apple", "school", "graduation-cap",
    "drum", "popcorn", "ticket", "bug", "droplets", "bird", "flower",
    "ice-cream-cone", "donut", "cupcake", "cake-slice", "cherry", "coins",
    # fast food
    "hamburger", "pizza", "cup-soda", "sandwich",
    # the great race
    "trophy", "medal", "timer",
    # cooking
    "chef-hat", "cooking-pot", "utensils", "egg-fried", "croissant", "soup",
    # hide-and-seek
    "eye", "eye-closed", "binoculars", "door-open", "package-open", "circle-help", "sofa",
    # caution tape
    "triangle-alert", "biohazard", "radiation", "construction", "ban", "hand",
    # babies, lava floor, toxic and poop themes
    "baby", "toilet", "wind", "flame", "stone",
    # movie night, camping, spa and hair salon themes
    "film", "clapperboard", "armchair", "camera", "projector", "tent", "bath", "scissors", "mirror-round",
    # snowball fight and pilots themes
    "cloud-snow", "plane", "helicopter",
    # carnival rides and cowboys
    "ferris-wheel", "roller-coaster",
    # disaster emergency
    "tornado", "megaphone", "life-buoy", "hard-hat",
    # the vault
    "vault", "cctv", "bell-ring", "scan-eye",
    # the big clean-up
    "mop",
    # Santa's office
    "scroll-text",
    # suitcases and travel
    "luggage", "earth", "tickets-plane",
    # gifts and toys
    "tag", "toy-brick", "package",
]
# our name -> (Iconify prefix, icon name, indexes of drawn elements to drop)
ICONIFY = {
    "santa-hat": ("iconoven", "santa-hat", []),
    "christmas-stocking": ("iconoven", "christmas-stocking", []),
    "sack": ("iconoven", "seed-sack", [1]),  # Santa's sack: the seed mark is removed
    "christmas-tree": ("iconoven", "christmas-tree", []),
    "handcuffs": ("iconoven", "handcuffs", []),
    "pet-bowl": ("iconoven", "pet-bowl", []),
    "owl": ("lucide-lab", "owl", []),
    "treasure-chest": ("iconoven", "treasure-chest", []),
    "pirate-flag": ("iconoven", "pirate-flag", []),
    "volcano": ("iconoven", "volcano", []),
    "dragon": ("iconoven", "dragon", []),
    "starfish": ("iconoven", "starfish", []),
    "sea-shell": ("iconoven", "sea-shell", []),
    "teddy-bear": ("iconoven", "teddy-bear", []),
    "disco-ball": ("iconoven", "disco-ball", []),
    "astronaut": ("iconoven", "astronaut", []),
    "planet": ("lucide-lab", "planet", []),
    "ufo": ("lucide-lab", "ufo", []),
    "pillow": ("lucide-lab", "pillow", []),
    "dinosaur": ("iconmind", "dinosaur-outline-regular", []),
    "dino-egg": ("uix", "dino-egg", []),
    "nurse-cap": ("iconoven", "nurse-cap", []),
    # Halloween, tooth fairy mouse, circus, garden
    "pumpkin": ("iconoven", "pumpkin", []),
    "bat": ("iconoven", "bat-halloween", []),
    "witch-hat": ("iconoven", "witch-hat", []),
    "cauldron": ("lucide-lab", "cauldron", []),
    "spider": ("lucide-lab", "spider", []),
    "tooth": ("iconoven", "tooth", []),
    "mouse": ("iconoven", "mouse-animal", []),
    "circus-tent": ("iconoven", "circus-tent", []),
    "ladybug": ("iconoven", "ladybug", []),
    "butterfly": ("lucide-lab", "butterfly", []),
    # fast food
    "french-fries": ("iconoven", "french-fries", []),
    "hot-dog": ("lucide-lab", "hot-dog", []),
    # the great race
    "sleigh": ("iconoven", "sleigh", []),
    "race-car": ("iconoven", "race-car", []),
    "flag-checkered": ("iconoven", "flag-checkered", []),
    "sled": ("iconoven", "sled", []),
    "go-kart": ("uix", "go-kart-pedal", []),
    # cooking
    "whisk": ("iconoven", "whisk", []),
    "rolling-pin": ("iconoven", "rolling-pin", []),
    "oven-mitt": ("iconoven", "oven-mitt", []),
    # duck invasion
    "duck": ("iconoven", "duck", []),
    "rubber-duck": ("uix", "rubber-duck", []),
    "duckling": ("uix", "duckling", []),
    "duck-sharp": ("iconoven", "duck-sharp", []),
    "duck-pet": ("uix", "duck-pet", []),
    # spies
    "spy-hat": ("iconoven", "spy-hat", []),
    "laser-grid": ("iconoven", "laser-grid", []),
    # the vault
    "gold-bars": ("iconoven", "gold-bars", []),
    # balloons
    "balloon-bunch": ("iconoven", "balloon-bunch", []),
    "balloon-star": ("iconoven", "balloon-star", []),
    "hot-air-balloon": ("iconoven", "hot-air-balloon", []),
    # baby elves
    "baby-bottle": ("iconoven", "baby-bottle", []),
    "pacifier": ("iconoven", "pacifier", []),
    "baby-cot": ("iconoven", "baby-cot", []),
    "baby-bib": ("iconoven", "baby-bib", []),
    "baby-shoes": ("iconoven", "baby-shoes", []),
    # poop and toilets
    "poop": ("iconoven", "poop", []),
    "toilet-paper": ("iconoven", "toilet-paper", []),
    # camping
    "campfire": ("iconoven", "campfire", []),
    # spa
    "candle": ("iconoven", "candle-spa", []),
    "towel-rolled": ("iconoven", "towel-rolled", []),
    "cucumber": ("iconoven", "cucumber", []),
    "lotus": ("iconoven", "lotus", []),
    # hair salon
    "comb": ("iconoven", "comb", []),
    "hair-brush": ("iconoven", "hair-brush", []),
    "hair-dryer": ("iconoven", "hair-dryer", []),
    "hair-spray": ("uix", "hair-spray", []),
    "barber-pole": ("iconoven", "barber-pole", []),
    # snowball fight
    "snowman": ("lucide-lab", "snowman", []),
    "mitten": ("iconoven", "mitten", []),
    "snow-fort": ("uix", "snow-fort", []),
    "igloo": ("iconoven", "igloo", []),
    "snow-angel": ("uix", "snow-angel", []),
    # pilots and skydivers
    "parachute": ("iconoven", "parachute", []),
    "biplane": ("uix", "biplane", []),
    "aviator-goggles": ("uix", "aviator-goggles", []),
    "paper-plane-toy": ("iconoven", "paper-plane-toy", []),
    # carnival rides
    "carousel-horse": ("iconoven", "carousel-horse", []),
    "cotton-candy": ("uix", "cotton-candy-stick", []),
    "bumper-cars": ("uix", "bumper-cars", []),
    "candy-apple": ("uix", "candy-apple", []),
    # cowboys
    "cowboy-hat": ("uix", "cowboy-hat", []),
    "steam-locomotive": ("iconoven", "steam-locomotive", []),
    "cactus": ("lucide-lab", "cactus", []),
    "sheriff-star": ("iconoven", "sheriff-star", []),
    "horseshoe": ("uix", "horseshoe-lucky", []),
    "cowboy-boot": ("uix", "cowboy-boot", []),
    "horse-head": ("iconoven", "horse", []),
    "banjo": ("iconoven", "banjo", []),
    # bogies, the little monsters
    "monster": ("iconoven", "monster", []),
    "monster-antenna": ("iconoven", "alien-face", []),
    "imp": ("iconoven", "face-devil", []),
    "claw-marks": ("uix", "claw-marks", []),
    # disasters
    "flood": ("iconoven", "flood", []),
    "meteor": ("iconoven", "meteor", []),
    "cracked-house": ("uix", "home-earthquake-damage", []),
    # the big clean-up
    "vacuum": ("iconoven", "vacuum", []),
    "stick-vacuum": ("uix", "stick-vacuum", []),
    "broom": ("iconoven", "broom", []),
    "mop-bucket": ("uix", "mop-bucket", []),
    "spray-bottle": ("lucide-lab", "bottle-spray", []),
    "dustpan": ("uix", "broom-and-dustpan", []),
    "cleaning-gloves": ("uix", "cleaning-gloves", []),
    # Santa's office
    "sealed-letter": ("iconoven", "seal-wax", []),
    "quill": ("iconoven", "quill", []),
    "holly": ("iconoven", "holly", []),
    "reindeer": ("iconoven", "reindeer", []),
    "bauble": ("iconoven", "ornament-ball", []),
    "postage-stamp": ("iconoven", "postage-stamp", []),
    "round-glasses": ("iconoven", "glasses", []),
    # suitcases and travel
    "suitcase": ("iconoven", "suitcase", []),
    "passport": ("iconoven", "passport", []),
    "luggage-tag": ("iconoven", "luggage-tag", []),
    "sunglasses": ("iconoven", "sunglasses", []),
    "beach-umbrella": ("iconoven", "beach-umbrella", []),
    # gifts and toys
    "ribbon-bow": ("lucide-lab", "tie-bow-ribbon", []),
    "gift-bag": ("uix", "gift-bag", []),
    "rocking-horse": ("iconoven", "rocking-horse", []),
    "toy-robot": ("iconoven", "robot", []),
    "spinning-top": ("iconoven", "spinning-top-lattu", []),
}
# Drawn for this site: path strings in the 24-unit box, like the converted ones.
DRAWN = {
    # a feather duster, tilted: a flared tuft of feathers on a collar and a long handle
    "feather-duster": [
        "M10.54 12.77C9.3 10.22 8.09 5.93 9.4 3.45A2 2 0 0 1 13.66 3.04A2 2 0 0 1 17.25 4.1A2 2 0 0 1 19.77 6.86A2 2 0 0 1 21.27 10.87C19.62 13.14 15.23 13.93 12.4 13.93Z",
        "M11.47 13.35L15.44 6.99",
        "M10.95 12.67L12.03 6.03",
        "M12.31 13.52L17.8 9.64",
        "M10.54 12.77L12.4 13.93L11.48 15.42L9.61 14.25Z",
        "M10.54 14.83L6.33 21.57",
    ],
    "carousel": [
        "M12 4.5v-2.75l2.5 1l-2.5 1",
        "M2.75 9.5C4 6.5 8 4.5 12 4.5s8 2 9.25 5Z",
        "M8.25 5.25L7 9.5M15.75 5.25L17 9.5",
        "M2.75 9.5q1.85 2.6 3.7 0q1.85 2.6 3.7 0q1.85 2.6 3.7 0q1.85 2.6 3.7 0q1.85 2.6 3.7 0",
        "M5.5 11.25v8M12 11.25v8M18.5 11.25v8",
        "M3 19.25h18v2.5H3Z",
    ],
}
CREDIT = {"iconoven": "IconOven, MIT", "lucide-lab": "Lucide Lab, ISC", "iconmind": "IconMind, MIT", "uix": "UIX Icons, MIT"}
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "js" / "decor-icons.js"


def num(v: str) -> float:
    return float(v)


def fmt(x: float) -> str:
    s = f"{x:.3f}".rstrip("0").rstrip(".")
    return s if s not in ("-0", "") else "0"


def to_path(el: ET.Element) -> str:
    tag = el.tag.split("}")[-1]
    a = el.attrib
    if tag == "path":
        return a["d"]
    if tag == "circle":
        cx, cy, r = num(a["cx"]), num(a["cy"]), num(a["r"])
        return (f"M{fmt(cx - r)} {fmt(cy)}a{fmt(r)} {fmt(r)} 0 1 0 {fmt(2 * r)} 0"
                f"a{fmt(r)} {fmt(r)} 0 1 0 {fmt(-2 * r)} 0Z")
    if tag == "ellipse":
        cx, cy, rx, ry = num(a["cx"]), num(a["cy"]), num(a["rx"]), num(a["ry"])
        return (f"M{fmt(cx - rx)} {fmt(cy)}a{fmt(rx)} {fmt(ry)} 0 1 0 {fmt(2 * rx)} 0"
                f"a{fmt(rx)} {fmt(ry)} 0 1 0 {fmt(-2 * rx)} 0Z")
    if tag == "line":
        return f"M{a['x1']} {a['y1']}L{a['x2']} {a['y2']}"
    if tag in ("polyline", "polygon"):
        pts = re.split(r"[\s,]+", a["points"].strip())
        pairs = [f"{pts[i]} {pts[i + 1]}" for i in range(0, len(pts) - 1, 2)]
        d = "M" + "L".join(pairs)
        return d + ("Z" if tag == "polygon" else "")
    if tag == "rect":
        x, y = num(a.get("x", "0")), num(a.get("y", "0"))
        w, h = num(a["width"]), num(a["height"])
        rx = num(a.get("rx", a.get("ry", "0")))
        if rx <= 0:
            return f"M{fmt(x)} {fmt(y)}h{fmt(w)}v{fmt(h)}h{fmt(-w)}Z"
        return (f"M{fmt(x + rx)} {fmt(y)}h{fmt(w - 2 * rx)}a{fmt(rx)} {fmt(rx)} 0 0 1 {fmt(rx)} {fmt(rx)}"
                f"v{fmt(h - 2 * rx)}a{fmt(rx)} {fmt(rx)} 0 0 1 {fmt(-rx)} {fmt(rx)}"
                f"h{fmt(-(w - 2 * rx))}a{fmt(rx)} {fmt(rx)} 0 0 1 {fmt(-rx)} {fmt(-rx)}"
                f"v{fmt(-(h - 2 * rx))}a{fmt(rx)} {fmt(rx)} 0 0 1 {fmt(rx)} {fmt(-rx)}Z")
    raise ValueError(f"unsupported element {tag}")


def main() -> None:
    lines = [
        f"// Generated by tools/build_icons.py from lucide-static {VERSION} (ISC License), IconOven, IconMind, UIX (MIT) and Lucide Lab (ISC); a few are drawn for this site.",
        "// Each icon is a list of SVG path strings, drawn as strokes, in a 24x24 box",
        "// unless ICON_BOX gives its own box [left, top, width, height].",
        "export const ICONS = {",
    ]
    boxes = {}
    for name in ICONS:
        url = f"https://cdn.jsdelivr.net/npm/lucide-static@{VERSION}/icons/{name}.svg"
        req = urllib.request.Request(url, headers={"User-Agent": "icon-fetch/1.0"})
        with urllib.request.urlopen(req, timeout=60) as r:
            svg = r.read().decode("utf-8")
        svg = re.sub(r"<!--.*?-->", "", svg, flags=re.S)
        root = ET.fromstring(svg)
        paths = [to_path(el) for el in root]
        body = ", ".join("'" + p.replace("'", "") + "'" for p in paths)
        lines.append(f"  '{name}': [{body}],")
    for name, (prefix, icon, drop) in ICONIFY.items():
        url = f"https://api.iconify.design/{prefix}.json?icons={icon}"
        req = urllib.request.Request(url, headers={"User-Agent": "icon-fetch/1.0"})
        with urllib.request.urlopen(req, timeout=60) as r:
            data = json.loads(r.read().decode("utf-8"))
        info = data["icons"][icon]
        box = [info.get("left", data.get("left", 0)), info.get("top", data.get("top", 0)),
               info.get("width", data.get("width", 24)), info.get("height", data.get("height", 24))]
        if box != [0, 0, 24, 24]:
            boxes[name] = box
        svg = f'<svg xmlns="http://www.w3.org/2000/svg">{info["body"]}</svg>'
        elements = [el for el in ET.fromstring(svg).iter() if el.tag.split("}")[-1] in
                    ("path", "circle", "ellipse", "line", "polyline", "polygon", "rect")]
        paths = [to_path(el) for i, el in enumerate(elements) if i not in drop]
        body = ", ".join("'" + p.replace("'", "") + "'" for p in paths)
        lines.append(f"  '{name}': [{body}], // {prefix}:{icon} ({CREDIT[prefix]})")
    for name, paths in DRAWN.items():
        body = ", ".join("'" + p + "'" for p in paths)
        lines.append(f"  '{name}': [{body}], // drawn for this site")
    lines.append("};")
    lines.append("export const ICON_BOX = {")
    for name, box in boxes.items():
        lines.append(f"  '{name}': {json.dumps(box)},")
    lines.append("};")
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    print(f"{len(ICONS) + len(ICONIFY) + len(DRAWN)} icons -> {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
