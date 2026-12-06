"""Encode a captured reel from its JPEG frames. Requires FFmpeg on PATH or FFMPEG."""
import argparse
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
LENGTH = {"town":125, "almanac":36, "interactions":83.2, "store":25, "shrine":25,
          "house-0":39, "house-1":39, "house-2":39}
CHAPTERS = [(0,"春晨 · 组装"),(14,"春风 · 绕樱"),(24,"阳台住宅 · 亲子客厅"),
            (37,"夏夜 · 橱窗"),(48,"暴雨 · 路缘"),(54,"雨后 · 车棚"),
            (63,"蓝灰住宅 · 画室"),(74,"秋风 · 街口"),(89,"坡顶住宅 · 琴房"),
            (101,"冬雪 · 参道"),(113,"破晓 · 回望")]


def encode(name, fps, frames, out):
    length = LENGTH[name]
    count = round(length * fps)
    frames = frames.resolve()
    if not all((frames / f"{i:05d}.jpg").is_file() for i in range(count)):
        raise ValueError(f"{name} requires {count} numbered frames at {fps} fps")
    out.parent.mkdir(parents=True, exist_ok=True)
    ff = os.environ.get("FFMPEG","ffmpeg")
    cmd = [ff,"-hide_banner","-loglevel","error","-y","-framerate",str(fps),
           "-i",str(frames / "%05d.jpg")]
    if name == "town":
        sound = frames / "score.wav"
        subprocess.run([sys.executable,str(ROOT/"film/score.py"),str(sound)],check=True)
        metadata = ";FFMETADATA1\n"
        for i,(start,title) in enumerate(CHAPTERS):
            end = CHAPTERS[i+1][0] if i+1 < len(CHAPTERS) else length
            metadata += f"[CHAPTER]\nTIMEBASE=1/1000\nSTART={start*1000}\nEND={end*1000}\ntitle={title}\n"
        chapter_file = frames / "chapters.txt"
        chapter_file.write_text(metadata,encoding="utf-8")
        cmd += ["-i",str(sound),"-f","ffmetadata","-i",str(chapter_file),"-map","0:v","-map","1:a",
                "-map_chapters","2","-c:a","aac","-b:a","144k"]
    cmd += ["-frames:v",str(count),"-vf","scale=iw:ih:in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p",
            "-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709",
            "-c:v","libx264","-preset","medium","-crf","21","-maxrate","4200k" if name=="town" else "2000k",
            "-bufsize","6500k" if name=="town" else "3200k","-movflags","+faststart",str(out)]
    subprocess.run(cmd,check=True)


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("name",choices=LENGTH)
    cli.add_argument("--fps",type=int,default=None)
    cli.add_argument("--frames",type=Path)
    cli.add_argument("--output",type=Path)
    args=cli.parse_args()
    folder = args.frames or Path(os.environ.get("FRAMES_DIR",ROOT/"film/frames"/args.name))
    fps = args.fps or int(os.environ.get("FPS",{"interactions":15,"almanac":18}.get(args.name,24)))
    encode(args.name,fps,folder,args.output or ROOT/"docs/media"/(("four-seasons" if args.name=="town" else args.name)+".mp4"))
