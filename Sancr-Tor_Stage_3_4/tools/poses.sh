#!/bin/sh
set -eu
index=0
for id in charles_lying celestina_lying coverlet charles_shutdown celestina_shutdown katarina_shutdown tan_shutdown bronn_shutdown pyrokar_shutdown patrol_guard_shutdown pale_guard_shutdown inn_chair; do
 path=assets/characters/pixel
 case $id in coverlet|inn_chair) path=assets/atlas/room;; esac
 x=$((index%3*512)); y=$((index/3*256))
 h=256; if [ "$id" = inn_chair ];then y=743; h=281; fi; if [ "$id" = pyrokar_shutdown ];then h=234; fi
 convert art/source/poses.png -crop "512x${h}+$x+$y" +repage -channel A -threshold 48% +channel -trim +repage -resize 220x220 -strip "$path/$id.png"
 index=$((index+1))
done
