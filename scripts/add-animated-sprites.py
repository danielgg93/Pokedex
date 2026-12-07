"""Add PokéAPI's Generation V animations to the built Kanto catalog."""

import argparse
import base64
import io
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import urlopen

from PIL import Image, ImageSequence

SPRITES = (
    "https://raw.githubusercontent.com/PokeAPI/sprites/"
    "d7b009d97244ac1454f6ef44ed808ad5b9f8edab/"
    "sprites/pokemon/versions/generation-v/black-white/animated"
)
MAX_FRAMES = 10


def encode_sprite(data):
    with Image.open(io.BytesIO(data)) as image:
        frames = []
        durations = []
        count = image.n_frames
        previous_sample = -1
        for index, frame in enumerate(ImageSequence.Iterator(image)):
            sample = index * MAX_FRAMES // max(count, MAX_FRAMES)
            duration = frame.info.get("duration", 100)
            if sample != previous_sample:
                frames.append(frame.convert("RGBA"))
                durations.append(duration)
                previous_sample = sample
            else:
                durations[-1] += duration

    output = io.BytesIO()
    frames[0].save(
        output, format="WEBP", save_all=True, append_images=frames[1:],
        duration=durations, loop=0, lossless=True,
    )
    return "data:image/webp;base64," + base64.b64encode(output.getvalue()).decode("ascii")


def add_sprite(entry, source):
    name = f"{entry['id']}.gif"
    if source:
        data = (source / name).read_bytes()
    else:
        with urlopen(f"{SPRITES}/{name}", timeout=25) as response:
            data = response.read()
    entry["sprites"]["animated"] = encode_sprite(data)
    return entry


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("catalog", type=Path)
    parser.add_argument("--source", type=Path, help="Use a local directory of source GIFs")
    args = parser.parse_args()
    entries = json.loads(args.catalog.read_text(encoding="utf-8"))
    with ThreadPoolExecutor(max_workers=12) as executor:
        entries = list(executor.map(lambda entry: add_sprite(entry, args.source), entries))
    args.catalog.write_text(json.dumps(entries, separators=(",", ":")), encoding="utf-8")


if __name__ == "__main__":
    main()
