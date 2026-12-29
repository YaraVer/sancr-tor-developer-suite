#!/bin/sh
set -eu
mkdir -p assets/atlas/room
crop_sprite(){
 convert "assets/props/room/$1.png" -crop "$2" +repage "assets/atlas/room/$1.png"
}
crop_sprite barrel 129x176+0+16
crop_sprite bed 445x412+0+0
crop_sprite bedside_cabinet 120x192+72+0
crop_sprite bookshelf 138x185+0+7
crop_sprite crate 151x175+0+17
crop_sprite room_chest 159x153+0+39
crop_sprite shutter_window 148x162+0+30
crop_sprite stool 169x160+0+32
crop_sprite wall_banner 140x175+0+17
crop_sprite wooden_door 84x104+6+9
convert art/source/terrain.png -crop 627x627 +repage -resize 384x384 -quality 94 assets/atlas/terrain%d.webp
i=0
for id in tardin grudo balin dvalin hillmi minzen patrol_guard zereks; do
 x=$((4+i%4*444))
 y=$((4+i/4*443))
 convert art/source/portraits2.png -crop "435x435+$x+$y" +repage -resize 240x240 "assets/portraits/$id.png"
 i=$((i+1))
done
i=0
for id in tardin grudo balin dvalin hillmi minzen patrol_guard zereks; do
 x=$((i%4*384))
 y=$((i/4*512))
 h=78
 if [ "$id" = "minzen" ] || [ "$id" = "zereks" ]; then h=94; fi
 convert art/source/static.png -crop "384x512+$x+$y" +repage -channel A -threshold '52%' +channel -trim +repage -resize "76x$h" -background none -gravity South -extent 80x112 -roll +0-6 "assets/atlas/$id.png"
 i=$((i+1))
done
convert assets/atlas/room/bed.png -crop 445x405+0+0 +repage -channel A -threshold 42% +channel assets/atlas/room/bed.png
