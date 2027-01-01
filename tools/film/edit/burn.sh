#!/bin/bash
# 边渲边压字幕：每个 4K 镜头一到就压好字幕，存 /content/join/cut/<镜头>.hevc；times.txt 每行：文件名 开始秒 帧数
cd /content/join; mkdir -p cut fonts; cp -f font.ttc fonts/
burn() { # 名字 开始 帧数
  local m=/content/film/$1.hevc o=cut/$1.hevc
  [ -s $m ] || return 0
  [ -s $o ] && [ $o -nt $m ] && return 0
  [ $(( $(date +%s) - $(stat -c %Y $m) )) -gt 20 ] || return 0
  local t0=$(date +%s)
  ffmpeg -v error -y -hwaccel cuda -r 24 -i $m -vf "setpts=(N/24+$2)/TB,format=yuv420p10le,ass=film.ass:fontsdir=fonts,setpts=N/24/TB,format=p010le" \
    -c:v hevc_nvenc -preset p6 -tune hq -profile:v main10 -rc vbr -b:v 40M -maxrate 60M -bufsize 80M -g 48 -bf 3 \
    -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -f hevc cut/$1.part </dev/null || { echo "FAILED $1"; return 0; }
  local n=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 cut/$1.part | tr -d ,)
  [ "$n" = "$3" ] || { echo "FRAMES $1 $n / $3"; return 0; }
  touch -r $m cut/$1.part; mv cut/$1.part $o; touch $o; echo "$1 $n frames $(( $(date +%s) - t0 )) s"
}
while :; do
  while read -r name start frames; do burn $name $start $frames; done < times.txt
  [ -e stop ] && break; sleep 20
done; echo BURNED
