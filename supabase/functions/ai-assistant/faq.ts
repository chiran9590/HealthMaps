// Built-in answers used when no AI key is configured, or when the AI service is unavailable
// (for example a free-tier rate limit). Keep these consistent with knowledge.ts.

const LEGEND_NOTE = "The colours are estimated by an AI model, so they show where to look rather than why.";

const FAQ: { match: RegExp; answer: string }[] = [
  {
    match: /\bred\b/i,
    answer:
      "On the health map, red marks the lowest health scores. On turf that usually means bare, thin, dry or stressed grass. Red is also what surfaces that aren't grass tend to look like: water, wet ground, paths, sand and buildings. Check the same spot on the normal map to see which it is. A red patch on a fairway or green is worth a quick look on site. " + LEGEND_NOTE,
  },
  {
    match: /yellow|orange/i,
    answer:
      "Yellow and orange sit in the middle of the scale: turf that is thinning, drought-stressed, patchy or recovering, or mixed ground. " + LEGEND_NOTE,
  },
  {
    match: /\bgreen\b/i,
    answer:
      "Green on the health map means healthy, dense, actively growing turf. Darker green generally means denser or healthier grass. " + LEGEND_NOTE,
  },
  {
    match: /white|no data|blank|transparent|missing/i,
    answer: "White or transparent areas have no data, usually the edge of the surveyed area or a gap in the drone coverage.",
  },
  {
    match: /colou?r|legend|scale|mean/i,
    answer:
      "The health map runs from red (lowest health: bare, thin or stressed turf, or non-grass surfaces like water, paths and sand) through yellow and orange (middle) to green (healthy, dense turf). White means no data. " + LEGEND_NOTE,
  },
  {
    match: /layer|boundary|wood|water|sand|bunker|heath|wetland|shrub|building|turf zone/i,
    answer:
      "The course layers are outlines from your club's GIS files: course boundary, buildings, open water, open sand, heathland, wetland and shrubs, woodland and turf zones. Switch them on in the panel of the main map. Clicking a shaded area shows its details, such as its area in hectares.",
  },
  {
    match: /compare|side by side|link|sync|together/i,
    answer:
      "The compare section shows the normal map and the health map side by side for the same area. While \"Link maps\" is ticked, panning or zooming one map moves the other. Untick it to move them separately.",
  },
  {
    match: /zoom|level|tile|blurry|resolution|detail/i,
    answer:
      "Maps are made of tiles at several zoom levels. The tiles your administrator uploaded cover a range, shown as \"Tiles: levels X to Y\" on the main map. If the health map doesn't appear, zoom in to at least the lowest level in that range.",
  },
  {
    match: /cause|why|patch|dry|disease|drought|fix|treat|problem/i,
    answer:
      "Red or yellow patches on managed turf can come from drought or irrigation gaps, disease, compaction and wear, poor drainage, pests or nutrient problems. The map can't tell which, so check the spot on site before treating it. This is general turf advice, not a diagnosis.",
  },
  {
    match: /health ?map|what is|how does|model|\bai\b|normal map/i,
    answer:
      "Your club has two sets of map tiles. The normal map is ordinary colour aerial photos of the course. The health map covers the same area, coloured by a turf-health score estimated by an AI model from those photos. Use the switch on the main map, or the compare section, to look at both.",
  },
];

export const SUGGESTED =
  "You could ask what red means on the health map, what the course layers show, or how the compare view works.";

export function faqAnswer(question: string): string | null {
  const hit = FAQ.find((f) => f.match.test(question));
  return hit ? hit.answer : null;
}
