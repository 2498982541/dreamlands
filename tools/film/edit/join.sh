#!/bin/bash
# 在 Colab 上拼成片：join.sh <总帧数>。母版直接相接成 clean.mp4，压好字幕的（burn.sh）相接成 titled.mp4，再出 1080p 的 small.mp4
set -e
cd ${JOIN:-/content/join}
wrap() { # 目录 输出：按 times.txt 的顺序接起来，逐帧核对时间
  while read -r name _; do [ -s $1/$name.hevc ] || { echo "MISSING $1/$name"; exit 1; }; done < times.txt
  cut -d' ' -f1 times.txt | sed "s#.*#$1/&.hevc#" | xargs cat > $2.hevc
  mkvmerge -q -o $2.mkv --default-duration 0:24fps --fix-bitstream-timing-information 0:1 $2.hevc; rm $2.hevc
  ffmpeg -v error -y -i $2.mkv -i sound.m4a -map 0:v -map 1:a -c copy -bsf:v "setts=time_base=1/24:duration=1:pts=round(PTS*24/1000):dts=round(DTS*24/1000)" \
    -video_track_timescale 24000 -tag:v hvc1 -movflags +faststart $2.mp4; rm $2.mkv
  n=$(ffprobe -v error -select_streams v -show_entries stream=nb_frames -of csv=p=0 $2.mp4 | tr -d ,)
  echo "$2 frames $n / $3"; [ "$n" = "$3" ]
  ffprobe -v error -select_streams v -show_entries packet=pts -of csv=p=0 $2.mp4 | tr -d , | sort -n | awk 'NR>1&&$1-p!=1000{n++} {p=$1} END{print "gaps",n+0; exit n>0}'
}
date; wrap ${MASTERS:-/content/film} clean $1; wrap cut titled $1; date; echo WRAPPED
ffmpeg -v error -y -hwaccel cuda -i titled.mp4 -vf "scale=1920:-2:flags=lanczos,format=yuv420p" -c:v h264_nvenc -preset p5 -tune hq -rc vbr -b:v 4500k -maxrate 9M -bufsize 14M \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -movflags +faststart small.mp4
for f in clean titled small; do echo $f; ffprobe -v error -show_entries format=duration,size,bit_rate:stream=codec_name,width,height,nb_frames -of default=nw=1 $f.mp4; done
date; echo JOINED
