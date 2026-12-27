# Trace the objects in a photo

These scripts name every object in a photo and find its exact outline, so the
app knows what someone circled. They run on your own computer and need no account.

You need Python with `torch`, `timm`, `opencv-python`, `numpy` and `pillow`, and
[MobileSAM](https://github.com/ChaoningZhang/MobileSAM) with its `mobile_sam.pt` weights.
The folder paths at the top of each script are the ones used so far. Change them to yours.

1. Put the photo (889 x 1245) in `photos/`, named after the room, such as `c64.jpg`.
2. Describe the room in a file in `rooms/`. One line per object, back to front, because
   later lines are painted over earlier ones:

       @c64
       walls;Pink walls;P 0,0 300,0 300,420 0,420;c.6;pink paint;bg
       sofa;Grey corner sofa;40,230,300,400;f-.4;grey corner sofa

   The parts are: id; name; where it is; scores; shopping search; `bg` for walls, floors
   and ceilings. "Where" is a box `left,top,right,bottom` on a 300 x 420 card, or a
   hand-drawn shape starting with `P`. Separate several with `/`. Scores use d c p e f t n for
   density, color, depth, era, formality, pattern and finish.
3. `python segment.py c64`, then `python show.py check.jpg c64` and look at `check.jpg`.
4. If there is art in the photo, add it to the list in `blur.py` and run that.
5. `python build.py` writes `deck.json`, `outlines.json` and the photos in the app.
6. `python names.py` makes contact sheets of every object with its name. Check each one.
