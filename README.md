# ShinkaViz

A 3D visualiser for the Japanese Shinkansen network in a Tron/Vectrex vector style: glowing edge lines on black, HDR bloom, and the day's timetable. There is no build step. `index.html` is the app (three.js r128 from cdnjs); data files are plain scripts.

The camera still prefers a **500 series** when one is running. Those are 8-car Kodama on the Sanyo Shinkansen (Shin-Osaka – Hakata). JR West ends its scheduled 500 series service on 13 January 2027.

The track is the whole network: ten lines, about 3,230 km of centreline, resampled at 50 m from OpenStreetMap. Lengths below are those centrelines.

| Line | km | Notes |
| --- | ---: | --- |
| Tokaido | 514 | Tokyo – Shin-Osaka |
| Sanyo | 553 | Shin-Osaka – Hakata; about half in tunnel, about 36% flagged bridge or viaduct |
| Kyushu | 258 | Hakata – Kagoshima-Chuo |
| Nishi-Kyushu | 66 | Takeo-Onsen – Nagasaki |
| Tohoku | 675 | Tokyo – Shin-Aomori |
| Hokkaido | 145 | Shin-Aomori – Shin-Hakodate-Hokuto, including the Seikan Tunnel |
| Joetsu | 270 | Omiya – Niigata |
| Hokuriku | 470 | Takasaki – Tsuruga |
| Yamagata | 150 | mini-Shinkansen, Fukushima – Shinjo |
| Akita | 128 | mini-Shinkansen, Morioka – Akita |

A station name shared by two lines (Tokyo, Shin-Osaka, Hakata, Omiya, Takasaki, and so on) joins them. Nishi-Kyushu shares no station with the rest, so its trains stay on that line. Each train is routed along the station graph and always moves forward on its own route.

## Running it

```
python3 -m http.server 8000      # in the repo folder, then open http://localhost:8000
```

The same tree is published with GitHub Pages (`.nojekyll`, so the files are served as they are):

<https://alexfry.github.io/ShinkaViz/>

The nose-shape editor is `editor.html` on the same host. Both pages include a Cloudflare Web Analytics beacon.

When the page can reach them, it streams **live map tiles** (a few seconds' timeout, then it gives up):

- **Map features:** [OpenFreeMap](https://openfreemap.org) vector tiles (OpenMapTiles schema): coastline and lakes, rivers, motorway and trunk roads, conventional railways, and building footprints near the camera. The Mapbox vector-tile decoder is built in.
- **Elevation:** [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Terrarium). Contours and the ground under the camera come from these. So does the track's height profile when the tiles along the line load: viaduct deck, low embankment, tunnels interpolated between portals. If they do not, the profile stays the procedural one.

Tiles are chosen around the camera, fine near and coarse far, and turned into line work per tile. Add `#offline` to the URL to skip the network. Offline, the track alignment is still the OpenStreetMap centreline, but heights are procedural noise and there is no coastline, roads or buildings. A local ground patch still follows the camera. The national contour grid is only built when the loaded network spans less than 900 km, which this one does not, so `#offline` on the full network has no contour sheet.

The geometry and the timetable are `<script>` tags, so the page also opens from disk; live tiles need a normal origin and a network.

## Controls

With the timetable loaded, the clock runs on Japan time (the day is 04:00–03:59): the present if a train is out, otherwise the next departure. **今 Now** jumps to the present and back to 1×. Speeds are **1×, 10×, 60× and 300×**. The scrubber under the clock shows how many trains are out across the day. Positions come from the booked times.

Camera, one set of buttons (on a phone they collapse into the camera icon):

- **Chase / Overview:** one orbit. Close in, it turns with the train; pulled out (the switch is about 30 km), north is up and the centre can drift off the train so you can pan the map. The two buttons fly between a chase preset and a view of the whole network. Zooming back in hands you the train nearest the middle of the view.
- **Cinematic:** stays on the followed train and cuts: flyby, tracking, aerial catching up, aerial left behind, long lens, pacing, a short spell on board, aerial orbit, nose, overhead, tunnel portal, the arrival, and the stand at the platform.
- **Tour:** the mode the page starts in. The same kinds of shot, but it hops to whichever train has something on (an arrival, a tunnel mouth, flat-out running, passing a landmark), flies an arc between them, and now and then pulls out over the whole network on the way.
- **Platform:** stand on any station's platform, either direction. Drag to look, pinch or scroll to zoom. A departure board lists the next trains and whether each stops or passes.
- **On board:** the cab, or a window on the left or right (third car). Drag to look around.

Other controls:

- **Train selector**, or click a train in the view (hover shows its name). The cameras and the info panel follow it. A 500 series is chosen at start when one is running, otherwise a Kodama, otherwise whatever is out.
- **表示 View:** a glow slider, and **集中 Distraction-free**. Distraction-free starts on: after three seconds with no input the panels fade, and they come back on a touch, click, move or key. The choice is kept in `localStorage`. While the live map is on, the same menu toggles terrain, coastline, rivers, motorways, trunk roads, railways and buildings, and that choice is kept too.
- **Full screen**, where the browser allows it (the button hides when it does not, as on iPhone Safari).
- Drag to orbit, pinch or scroll to zoom, in Chase and Overview.

## How it works

### Projection

`tools/geo.py` and the page share one projection, `lcc-jp-1`: a Lambert conformal conic on a sphere (standard parallels 33°N and 41°N, origin 37°N 137°E). Shapes stay right from Kagoshima to Hokkaido, and distances are within about 1% across the network. Coordinates are metres, x east, z south, which is the three.js convention here. Every line file is in that projection and the lines are packed end to end; a train's position is metres along its own route, then mapped back onto a line.

### Rendering

Lines are additive and HDR. Train bodies and building volumes are black occluders, so they hide the lines behind them. The scene is drawn in one pass: trains share the depth buffer with the terrain, the buildings and the tunnel arches.

Train outlines are an inverted hull (back faces, pushed out along the normal) at a constant pixel width. The feature lines are authored: window band, stripes, doors, cab glazing, bogies, lamps. A pantograph is drawn only on the 500 series (see Limitations).

Bloom is a 5-level downsample and blur, a narrow core plus a wide halo, mixed by the glow slider. The tone map is per-channel exponential (`1 - exp(-c)`) and then a 2.2 gamma, with a vignette, so a bright saturated line goes white-hot. Render targets are half-float. If those are missing, the page uses 8-bit targets and scales the line values to fit.

Level of detail, for everything except a 500 series (those stay at full detail): within 3.5 km of the camera, a car is instanced geometry, up to 160 of each car type. The overview fade runs from 20 km out to 300 km; past halfway, the near models are dropped. Farther cars are tapered boxes, and from roughly 6 km each train is also a coloured dot. Instances are placed relative to the camera so the vertices stay precise anywhere in Japan. Long line geometry is stored relative to 40 km chunks for the same reason.

The followed train lights a short stretch of its own rails, white ahead of the leading wheels and red behind the trailing ones (about a car length). A screen-space persistence shader is still in `index.html`; the frame loop does not run it.

### Motion

Between stops the train accelerates, cruises and brakes so that it covers the booked time. Acceleration is 2.6 km/h per second and braking 2.8; the cruise is capped at 300 km/h, or 320 km/h for Hayabusa and Komachi. Coupled pairs (Hayabusa with Komachi, Yamabiko with Tsubasa, and any other pair that shares times) are slid nose to tail so they do not sit on top of each other. The mini-Shinkansen is put at the north end of a Komachi pair and the Tokyo end of a Tsubasa pair.

Without `data/sanyo-timetable.js` the page falls back to an invented Sanyo day (Nozomi, Sakura and Kodama only).

## Data and pipeline

### Lines

`tools/lines.json` lists every line: the OpenStreetMap name pattern, a search box, the stations in running order, and `mini` for the two mini-Shinkansen (those also match the conventional line they run on).

`tools/build_network.py` asks the Overpass API (the mirrors and retries live in `osm_sanyo.py`), orders the rails along the stations, mean-shifts a centreline onto the running lines, resamples to 50 m, and flags each sample as plain, tunnel or bridge. NumPy and SciPy make the fit fast; without them it does the same thing in pure Python. It writes `data/lines/<id>.js` and `data/lines/index.js`.

```
python3 tools/build_network.py                 # every line
python3 tools/build_network.py sanyo tohoku    # or a subset
```

Each line file is `(window.SHINKA_LINES||{})["<id>"] = { proj, step, xz, flags, stations, mini, ... }`. `xz` is interleaved east/south metres. `flags` is one character per sample: `0` plain, `1` tunnel, `2` bridge or viaduct. `stations` is `{ ja, en, s }` with `s` the chainage in metres. `data/lines/index.js` is `window.SHINKA_NET`, the list the page loads before it fetches each line file.

The **Lines** Action (`.github/workflows/lines.yml`) rebuilds this when the builder, `tools/lines.json`, `tools/geo.py` or the workflow changes on `main`, on a monthly schedule, or by hand (`workflow_dispatch`, optional line ids). It commits `data/lines` if anything changed and asks GitHub Pages to republish.

If the line files are missing or the projection does not match, the page falls back to `data/sanyo-line.js` (an older Sanyo-only centreline, local metres from 34.2°N 133°E) and, failing that, a smooth curve through the Sanyo stations.

### Timetable

`data/sanyo-timetable.js` is one day for the whole network. The filename is the original Sanyo scrape. It is `window.SANYO_TT = { date, generated, source, trains }`. Each train has `name`, `type`, `num`, `stock`, `cars`, `dest`, `dir` (odd numbers run down, away from Tokyo) and `stops`: `[station, arrival, departure]` in seconds after midnight JST, with times after midnight past 86400. A coupled train may carry `couple: [type, number]`. The file in the tree is whatever the last run wrote; the Action replaces it.

`tools/build_timetable.py` reads JR West (`timetable.jr-odekake.net`: the Tokaido–Sanyo–Kyushu and Hokuriku line tables, plus Shin-Osaka, Okayama, Hiroshima and Hakata), then JR East (`tools/build_jreast.py`, `timetables.jreast.co.jp`: Tohoku, Hokkaido, Akita, Yamagata, Joetsu, Hokuriku) and JR Kyushu (`tools/build_jrkyushu.py`, the Nishi-Kyushu Kamome from Nagasaki and Isahaya). A JR East or JR Kyushu failure is logged and the rest is still written. Fewer than 150 trains and it refuses to write.

```
python3 tools/build_timetable.py
python3 tools/build_timetable.py --date 20261204 --dump tools/.cache/pages
```

The **Timetable** Action (`.github/workflows/timetable.yml`) runs this every morning at 04:17 JST, and also when the scraper or the workflow changes on `main`, or by hand for a chosen date. It commits `data/sanyo-timetable.js` when it changed and asks Pages to republish.

JR East's pages leave the series and the car count blank. The app fills those in: E5 for Hayabusa (a fixed list of Hayabusa numbers runs as H5), Hayate, Yamabiko and Nasuno; E6 Komachi; E8 Tsubasa; E7/W7 for the Hokuriku and Joetsu services. A missing car count becomes the usual formation for that service (16 for an N700 that is not a Kyushu train), clamped between 4 and 16. A 500 series is drawn with its own model only when the file says `500` and 8 cars.

Service types the app knows: Nozomi, Hikari, Kodama, Mizuho, Sakura, Tsubame, Kamome, Kagayaki, Hakutaka, Tsurugi, Asama, Hayabusa, Hayate, Yamabiko, Nasuno, Komachi, Tsubasa, Toki, Tanigawa.

### Train models

`js/trainmodels.js` builds every car from a spec. The numbers live in `data/models/<family>.js` as `window.MODELS.<family>` (profile tables, creases, a `DETAILS` list for livery, doors, windows and glazing). Families:

| File | What it is |
| --- | --- |
| `s500.js` | 500 series, fitted to a JR West V-set elevation (27 m end car, 15 m nose) |
| `n700.js` | N700 family: N700A Nozomi (white, blue stripe), 7000/8000 series Sakura and Kodama (navy, gold stripe), N700S Kamome. Fitted to an N700 Sakura drawing; nose contours are traced in the front view and projected back onto the nose |
| `r700.js` | 700 series Rail Star (8-car Sanyo Kodama): the flat duck-bill nose, blue-grey cab cowl, navy band and yellow stripe |
| `e5.js` | E5, and the H5 as the same shape with purple in place of the pink |
| `e6.js` | E6 Komachi, the mini-Shinkansen width, derived from the E5 tables |
| `e8.js` | E8 Tsubasa, a short nose; the section is the E5 tables compressed (no full drawing) |
| `e7.js` | E7/W7, ivory, sky-blue and copper, headlights low on the nose |

An 800 series is labelled 800 series and drawn with the N700 geometry and the Kyushu livery.

`index.html?draft` builds from the editor's unsaved copies in this browser's `localStorage` instead of the files.

### Older Sanyo-only scripts

These still run. The page takes the network from `data/lines`:

```
python3 osm_sanyo.py sanyo.json
python3 build_line.py sanyo.json data/sanyo-line.js
python3 osm_context.py osm-context.json        # needs data/sanyo-line.js; caches tiles in .cache/
python3 build_context.py osm-context.json data/sanyo-context.js
```

`build_context.py` writes coastline, rivers, roads and conventional railways for a Sanyo corridor (`data/sanyo-context.js`). The page never loads that file. With live tiles those layers come from OpenFreeMap; offline they are absent.

## Nose shape editor

`editor.html` edits `data/models/<family>.js` with the same builder the app uses.

Shape mode is the profile tables and the creases that make the surface, drawn over the side, plan and front views, with a 3D view. Details mode is the lines laid onto the surface (stripes, doors, windows, glazing, lamps); **+ Add detail** creates one. Drag a point, double-click a line to insert one, Delete to remove it. **Image…** loads a reference drawing into a view; **Align** pins it and scales it. Edits autosave as a draft in this browser. **Save file…** saves or downloads `<family>.js` to commit as `data/models/<family>.js`. **Open app with drafts** is `index.html?draft`.

## Limitations

- **Stations are generic.** Passing loops and platforms are the same shape everywhere. The running lines sit 2.15 m off the centreline. A train that stops swings out 5 m to a platform loop; a Kodama at a major station swings out 14 m. The loops are drawn whether or not they match the real station.
- **Much of the timetable has no series or no car count.** JR East's pages supply neither, and many JR West rows name the series without a formation. The app substitutes the defaults above.
- **800 series** reuses the N700 body. The E8 nose is the E5 tables compressed onto a 9 m nose. The E6 is the E5 tables narrowed.
- **500 series pantograph** type and position are unverified. It is drawn on the 3rd and 6th cars; other families have no pantograph.
- **The Sanyo scrape misses short workings** that never call at Shin-Osaka, Okayama, Hiroshima or Hakata (a Himeji–Okayama Kodama, for example).
- **The Kamome can be absent.** If the JR Kyushu fetch fails, the timetable is still committed without those trains, and the Nishi-Kyushu line then has track but no service. The same is true of JR East.
- **H5 formations** are a fixed list of Hayabusa numbers kept in the page, separate from the timetable.
- **Trails.** The followed train has a rail glow of about a car length. A world-space history of where each train has been is still open.
- **Offline terrain** is procedural noise. The page still marks that profile as a stand-in for a GSI DEM. Live terrain is AWS Terrarium.

## Credits

OpenStreetMap data is © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). The page shows that credit. Live vector tiles are OpenFreeMap © OpenMapTiles; live terrain is Terrain Tiles (Mapzen, AWS Open Data). The page credits those when it is using them.

The timetable is scraped from JR West, JR East and JR Kyushu's public timetable sites. This repository does not state terms for that data.

There is no `LICENSE` file.
