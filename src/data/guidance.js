// Pre-written guidance, distilled from the interior-design-consultant skill.
// The app only picks and joins these pieces; it writes nothing itself.
//
// Each side of each quality has:
//   rooms   finishes "You kept 6 of 6 …"
//   means   what the leaning says about their taste
//   avoid   what someone leaning this way should leave out
//   move    one thing to do about it, with a cheaper or reversible route
//   search  terms to paste into a shop or secondhand site

export const QUALITIES = {
  density: {
    name: 'how much is in a room',
    low: {
      rooms: 'spare, open rooms',
      means: 'You like a room with space around things, where each object gets noticed.',
      avoid: 'Crowded shelves and lots of small objects',
      move: ['Clear one surface completely', 'Put everything away, then return one object you love. The space around it does the work.', 'Costs nothing.'],
      search: ['low solid wood bench', 'large ceramic vessel handmade'],
    },
    high: {
      rooms: 'full, layered rooms',
      means: 'You like a room with plenty in it: books, objects, things with a story.',
      avoid: 'Bare rooms with nothing on show',
      move: ['Group what you already own', 'Gather objects by color or material onto one shelf or table. Together they read as a collection, not clutter.', 'Costs nothing.'],
      search: ['tall wood bookcase vintage', 'gallery wall frames mixed'],
    },
  },
  color: {
    name: 'color',
    low: {
      rooms: 'rooms in muted color',
      means: 'You settle where color stays soft and tones sit close together.',
      avoid: 'Strong, saturated wall color',
      move: ['Keep the tones close and add three textures', 'With little color, texture stops a room going flat. Try something nubby, something smooth and something woven.', 'Start with a throw and one cushion cover.'],
      search: ['undyed wool throw', 'textured linen cushion cover'],
    },
    high: {
      rooms: 'rooms in strong color',
      means: 'Strong color draws you in. You want a room that commits to it.',
      avoid: 'All-beige, all-gray schemes',
      move: ['Paint one small, enclosed space', 'A hallway, a door or the back of a bookcase is a cheap place to be brave. Live with a painted sample for two days first.', 'Renting? Use a large colored lampshade or curtain.'],
      search: ['colored lampshade large', 'painted side table vintage'],
    },
  },
  depth: {
    name: 'brightness',
    low: {
      rooms: 'light, airy rooms',
      means: 'You gravitate to rooms that feel bright and open.',
      avoid: 'Dark walls and heavy curtains',
      move: ['Hang curtains wide of the window', 'Choose pale, unlined fabric. Hang the rod near the ceiling and let it run 8 to 12 inches past the frame on each side, so the glass stays clear.', 'A tension rod or no-drill bracket suits some rentals.'],
      search: ['white linen curtains 96 inch', 'large round mirror wood frame'],
    },
    high: {
      rooms: 'dark, moody rooms',
      means: 'You like a room that feels enclosed and atmospheric, better by lamplight than at noon.',
      avoid: 'Bright white walls and overhead light',
      move: ['Wrap one room in a single deep color', 'Paint walls, trim and doors the same shade so the edges blur. A small or dim room is the best place to try it.', 'Renting? Use dark curtains, a dark rug and low lamps.'],
      search: ['dark green velvet curtains', 'vintage brass table lamp'],
    },
  },
  era: {
    name: 'age',
    low: {
      rooms: 'contemporary rooms',
      means: 'Current, uncomplicated shapes suit you better than anything period.',
      avoid: 'Ornate antiques and period detail',
      move: ['Swap two small pieces for one simple one', 'Fewer, plainer shapes make a room read as modern faster than anything new and shiny.', 'Sell the small pieces to pay for the single one.'],
      search: ['simple oak coffee table round', 'modern floor lamp matte'],
    },
    high: {
      rooms: 'rooms with historic pieces',
      means: 'You like furniture with some age on it, and rooms that feel as if they were always there.',
      avoid: 'Brand-new pieces with no character',
      move: ['Buy one old wood piece before anything new', 'Brown wood furniture is often cheap secondhand and better made than new pieces at the same price.', 'Check estate sales and local listings.'],
      search: ['antique wood chest of drawers', 'vintage wool rug worn'],
    },
  },
  formality: {
    name: 'formality',
    low: {
      rooms: 'relaxed rooms',
      means: 'You want a room people can flop down in. Nothing too arranged.',
      avoid: 'Stiff, formal arrangements',
      move: ['Break up one matching pair', 'Swap one of two matching lamps, chairs or side tables for something similar but different. The room loosens at once.', 'Trade pieces between rooms before you buy.'],
      search: ['loose linen sofa cover', 'low lounge chair wood vintage'],
    },
    high: {
      rooms: 'formal rooms',
      means: 'Order pleases you: clear centers, pairs, a sense of occasion.',
      avoid: 'Loose, improvised layouts',
      move: ['Set two matching lamps either side of a clear center', 'A sofa, a bed or a fireplace all work as the middle. Symmetry makes ordinary furniture look deliberate.', 'Two inexpensive lamps with the same shade are enough.'],
      search: ['pair of table lamps matching', 'framed print set of two'],
    },
  },
  pattern: {
    name: 'pattern',
    low: {
      rooms: 'rooms with plain surfaces',
      means: 'Plain surfaces suit you. You would sooner notice wood grain than a print.',
      avoid: 'Busy prints and patterned walls',
      move: ['Let grain and weave replace print', 'Look for visible wood grain, slubby linen or a ribbed rug. You get interest without pattern.', 'One woven basket or jute rug is a good first test.'],
      search: ['ribbed jute rug natural', 'solid oak stool visible grain'],
    },
    high: {
      rooms: 'boldly patterned rooms',
      means: 'Pattern makes you happy, and more than one at a time.',
      avoid: 'Plain, unpatterned rooms',
      move: ['Mix one large print, one stripe and two solids', 'Pick the large print first, then pull every other color from it. The solids give your eye somewhere to rest.', 'Start with cushion covers before a sofa or wallpaper.'],
      search: ['large floral cushion cover', 'striped cotton throw'],
    },
  },
  finish: {
    name: 'finish',
    low: {
      rooms: 'rooms with rustic, handmade finishes',
      means: 'Raw wood, pottery and woven texture are your comfort zone.',
      avoid: 'Glossy lacquer and chrome',
      move: ['Add one older or handmade piece', 'A worn stool, a pottery lamp or a woven basket breaks up anything new and smooth.', 'Look secondhand first.'],
      search: ['vintage ceramic table lamp', 'rustic solid wood stool'],
    },
    high: {
      rooms: 'rooms with polished finishes',
      means: 'You like crisp edges and a bit of shine: glass, brass, lacquer.',
      avoid: 'Rough, unfinished wood and pottery',
      move: ['Give each area one thing that shines', 'One brass, glass or lacquer piece per area lifts the room. More than that and they compete.', 'A brass picture light or a glass lamp is an easy start.'],
      search: ['brass floor lamp slim', 'glass side table round'],
    },
  },
};

// first  the opening move: lighting or rug, which help nearly every home
// lead / accent  the two halves of "Warm and collected, with a quiet streak."
export const STYLES = {
  quiet_tactile: {
    lead: 'calm and tactile', accent: 'a quiet, tactile streak',
    first: ['Swap the ceiling light for three soft lamps', 'Set them at different heights with warm 2700K bulbs. Side light brings out texture, which is what a calm room lives on.', 'Paper lantern shades cost very little.'],
    search: ['paper lantern floor lamp', 'washed linen curtains'],
    studios: [
      ['Rose Uniacke', 'London', 'Light, air and one well-chosen piece per room.'],
      ['Axel Vervoordt', 'Antwerp', 'Worn, humble objects given plenty of space.'],
      ['Joseph Dirand', 'Paris', 'Strict proportion, warmed by dramatic stone.'],
    ],
  },
  classical_restored: {
    lead: 'classic and settled', accent: 'a respect for the classics',
    first: ['Get the rug size right', 'The front legs of every seat should rest on it, and it should run at least 6 inches past each end of the sofa. Measure first.', 'Layer a small old rug over a large plain jute one.'],
    search: ['vintage wool rug 8x10', 'brass picture light'],
    studios: [
      ['Gil Schafer', 'New York', 'Traditional houses planned for how people live now.'],
      ['Bunny Williams', 'New York', 'Comfortable, sociable rooms built up slowly.'],
      ['Studio Peregalli Sartori', 'Milan', 'New rooms that seem to have always been there.'],
    ],
  },
  layered_colorful: {
    lead: 'layered and colorful', accent: 'a taste for color and pattern',
    first: ['Start with a patterned rug you love', 'Take every other color in the room from it. The front legs of every seat should rest on it. Measure first.', 'Flatweaves and secondhand rugs cost least.'],
    search: ['patterned flatweave rug 8x10', 'printed lampshade'],
    studios: [
      ['Beata Heuman', 'London', 'Playful detail on a practical base.'],
      ['Reath Design', 'Los Angeles', 'Rich color and pattern that looks gathered over years.'],
      ['Corey Damen Jenkins', 'New York', 'Classical order carrying very bold color.'],
    ],
  },
  collected_modern: {
    lead: 'warm and collected', accent: 'a relaxed, collected side',
    first: ['Swap the ceiling light for three lamps', 'Set them at different heights with warm 2700K bulbs, so the room has pools of light and some shadow.', 'Secondhand lamps with new shades cost least.'],
    search: ['vintage ceramic table lamp', '8x10 jute flatweave rug'],
    studios: [
      ['Commune Design', 'Los Angeles', 'Wood, craft and handmade pieces that look gathered.'],
      ['Heidi Caillier', 'Seattle', 'Moody, lived-in rooms built around vintage finds.'],
      ['Michael K. Chen Architecture', 'New York', 'Clever, warm answers to very small homes.'],
    ],
  },
};
