"""Cut the three looping README previews from the finished MP4 files."""
import os
from pathlib import Path
import subprocess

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


if __name__ == "__main__":
    preview("four-seasons", [("four-seasons", t, 1.7) for t in (3,17,31.1,42,50,58,70.2,81,95.4,107,120)], 460, 8)
    preview("rooms", [("house-0",13.7,2), ("house-1",5.9,2), ("house-2",21.2,2),
                      ("store",5.5,2), ("shrine",11.8,2)], 480, 8)
    preview("interactions", [("interactions", t, 2.85) for t in (0,25.6,67.2,70.4,80)], 460, 8)
