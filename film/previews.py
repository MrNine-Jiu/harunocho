"""Create the README animations from the finished MP4 files."""
import argparse
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

MEDIA = Path(__file__).resolve().parents[1] / "docs" / "media"


def preview(name, clips, width, fps):
    command = [os.environ.get("FFMPEG", "ffmpeg"), "-loglevel", "error", "-y"]
    filters = []
    for i, (source, start, seconds) in enumerate(clips):
        command += ["-ss", str(start), "-t", str(seconds), "-i", str(MEDIA / f"{source}.mp4")]
        filters.append(f"[{i}:v]setpts=PTS-STARTPTS,fps={fps},scale={width}:-2:flags=lanczos,setsar=1[v{i}]")
    inputs = "".join(f"[v{i}]" for i in range(len(clips)))
    filters += [f"{inputs}concat=n={len(clips)}:v=1:a=0,split[a][b]",
                "[a]palettegen=max_colors=144:stats_mode=diff[p]",
                "[b][p]paletteuse=dither=bayer:bayer_scale=4[out]"]
    subprocess.run(command + ["-filter_complex", ";".join(filters), "-map", "[out]", "-loop", "0",
                              str(MEDIA / f"{name}.gif")], check=True)


def full_loops():
    """Keep every scene in order and shorten its running time to two thirds."""
    folder = MEDIA / "autoplay"
    folder.mkdir(exist_ok=True)
    names = ("four-seasons", "house-0", "house-1", "house-2", "store", "shrine", "almanac", "interactions")
    with TemporaryDirectory(dir=folder) as temp:
        for name in names:
            output = Path(temp) / f"{name}.webp"
            subprocess.run([
                os.environ.get("FFMPEG", "ffmpeg"), "-loglevel", "error", "-y",
                "-i", str(MEDIA / f"{name}.mp4"), "-map", "0:v:0", "-an",
                "-vf", "setpts=(PTS-STARTPTS)/1.5,fps=12,scale=576:324:flags=lanczos",
                "-c:v", "libwebp_anim", "-quality", "56", "-compression_level", "4",
                "-loop", "0", str(output)
            ], check=True)
            output.replace(folder / output.name)
            print(f"Encoded {name}", flush=True)
        still = Path(temp) / "interactions-still.jpg"
        subprocess.run([
            os.environ.get("FFMPEG", "ffmpeg"), "-loglevel", "error", "-y",
            "-ss", "0.6", "-i", str(MEDIA / "interactions.mp4"),
            "-vf", "scale=576:324", "-frames:v", "1", "-q:v", "3", str(still)
        ], check=True)
        still.replace(folder / still.name)


def highlights():
    preview("four-seasons", [("four-seasons", t, 1.7) for t in (3,17,31.1,42,50,58,70.2,81,95.4,107,120)], 460, 8)
    preview("rooms", [("house-0",13.7,2), ("house-1",5.9,2), ("house-2",21.2,2),
                      ("store",5.5,2), ("shrine",11.8,2)], 480, 8)
    preview("interactions", [("interactions", t, 2.85) for t in (0,25.6,67.2,70.4,80)], 460, 8)

if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--autoplay", action="store_true", help="encode all eight full-length silent loops at 1.5×")
    if cli.parse_args().autoplay:
        full_loops()
    else:
        highlights()
