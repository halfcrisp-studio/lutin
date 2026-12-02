"""Write the list of files and the version into sw.js (the offline copy of the app).

Run from the repository root after changing a file of the app: python tools/build_sw.py
The version changes with the content of the files, so phones drop the old copy.
"""
import hashlib
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
PATTERNS = ["*.html", "icon.svg", "manifest.webmanifest", "css/*.css", "js/*.js", "fonts/*.woff2", "icons/*.png"]


def main() -> None:
    files = sorted({p.relative_to(ROOT).as_posix() for pattern in PATTERNS for p in ROOT.glob(pattern)})
    digest = hashlib.sha1()
    for name in files:
        digest.update(name.encode())
        digest.update((ROOT / name).read_bytes())
    version = f"lutin-{digest.hexdigest()[:10]}"
    listing = ",\n  ".join(f"'{name}'" for name in ["./"] + files)
    block = f"// <generated>\nconst VERSION = '{version}';\nconst FILES = [\n  {listing},\n];\n// </generated>"
    sw = ROOT / "sw.js"
    text = sw.read_text(encoding="utf-8")
    text, n = re.subn(r"// <generated>.*?// </generated>", lambda _: block, text, flags=re.S)
    assert n == 1, "markers not found in sw.js"
    sw.write_text(text, encoding="utf-8", newline="\n")
    print(f"{len(files) + 1} files, {version}")


if __name__ == "__main__":
    main()
