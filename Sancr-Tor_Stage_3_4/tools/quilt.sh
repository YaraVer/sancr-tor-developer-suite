#!/bin/sh
# Project the seam onto three mattress anchors at twice display size.
convert art/source/quilt34.png -alpha on -virtual-pixel transparent -define distort:viewport=350x318+0+0 -distort Affine '68,610 34,179  978,84 178,104  1502,376 288,157' -strip PNG32:assets/atlas/room/quilt34.png
