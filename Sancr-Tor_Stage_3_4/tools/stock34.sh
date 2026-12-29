#!/bin/sh
# Export individual transparent inventory sprites at the engine's fixed UI resolution.
set -eu
mkdir -p assets/ui/stock
n=0
for id in healing_potion fire_age_potion beer_keg decoy_keg contact_letter scrl01-molit collarFit gold fresh_hops wormwood juniper young_wort meat honey alcohol_flask Key002-Pdvl;do
 x=$((n%4*313));y=$((n/4*313))
 convert art/source/stock34.png -crop "313x313+$x+$y" +repage -trim +repage -filter Lanczos -resize 56x56 -background none -gravity center -extent 64x64 -strip "PNG32:assets/ui/stock/$id.png"
 n=$((n+1))
done
