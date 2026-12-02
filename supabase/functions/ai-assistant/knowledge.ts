// What the assistant knows about HealthMaps. EDIT THIS FILE to match your real legend and classes,
// then run:  supabase functions deploy ai-assistant
//
// The colour meanings below are a sensible DEFAULT for a red-to-green health scale. Replace them with
// your model's exact legend (and the list of area classes) so answers are precise.

export const KNOWLEDGE = `
ABOUT HEALTHMAPS
- HealthMaps shows the condition of a golf course's turf from drone photos. Every club has two sets of map tiles:
  * the "normal map": ordinary colour aerial photos of the course;
  * the "health map": the same area, coloured by an estimated turf-health score produced by an AI model from the photos.
- The dashboard shows: a main map (switch between Normal map and Health map, opacity slider, course layers), a compare view with the normal map and the health map side by side (they move and zoom together while "Link maps" is on), and this assistant.
- Zoom numbers shown on the maps use the same numbering as the tile folders. Tiles exist only for the zoom levels the club's administrator uploaded (shown as "Tiles: levels X-Y").

HEALTH MAP COLOURS (default legend)
- Red: the lowest health scores. On turf this usually means bare, thin, dry or stressed grass. Red is also what surfaces that are not living grass tend to look like: water, wet or waterlogged ground, paths, sand, buildings.
- Orange and yellow: middle of the scale. Turf that is thinning, drought-stressed, patchy or recovering, or mixed ground.
- Green: healthy, dense, actively growing turf. Darker green generally means denser or healthier.
- White or transparent: no data (edge of the surveyed area).
- Colours are relative scores estimated by an AI model. They indicate where to look; they do not diagnose the cause.

HOW TO READ IT
- Compare a red area with the same spot on the normal map to see what is actually there: a path or bunker is expected to be red, a fairway is not.
- Red patches on managed turf (greens, tees, fairways) are worth inspecting on site. Common general causes: drought or irrigation gaps, disease, compaction and traffic wear, poor drainage, pests, nutrient problems. The map cannot tell which, so a site check is needed before treatment.

COURSE LAYERS (outlines from the club's GIS files; switch them on in the main map's panel)
- Course boundary, Buildings, Open water, Open sand (bunkers and sandy areas), Heathland, Wetland and shrubs, Woodland, and Turf zones for the course's holes. Clicking a shaded area shows its properties, such as its area in hectares.
`;
