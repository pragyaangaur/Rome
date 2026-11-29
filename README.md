![Rome in a Day](docs/images/banner.jpg)

<h1 align="center">Rome in a Day</h1>

<p align="center">
A live model of modern Rome that you can explore in your browser.<br>
Fly from the Vatican to Termini, throw a coin in the Trevi Fountain and watch the city light up when the sun sets in Rome.
</p>

<p align="center">
<a href="https://pragyaangaur.dev/Rome/"><img alt="Open the map" src="https://img.shields.io/badge/Open%20the%20map-pragyaangaur.dev%2FRome-9b3d1e?style=for-the-badge"></a>
</p>

<p align="center">
<img alt="Runs in any browser" src="https://img.shields.io/badge/runs%20in-any%20browser-62B47A">
<img alt="Built with three.js" src="https://img.shields.io/badge/built%20with-three.js-black">
<img alt="Map data OpenStreetMap" src="https://img.shields.io/badge/map%20data-OpenStreetMap-7EBC6F">
<img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-lightgrey">
</p>

<p align="center">
If you enjoy walking round it, or you build your own city from it, please star the repo. It helps other people find it.
</p>

Every street, building, park and bend of the Tiber sits where it is in the real city, because the whole model is built from OpenStreetMap. It covers about 5 by 5 km of central Rome. The light follows the real clock in Rome and the weather is live, so if you open it in the evening you see Rome at night. There is nothing to install, and it works on a phone.

## How to explore it

Open [pragyaangaur.dev/Rome](https://pragyaangaur.dev/Rome/) and move around like you would on any map.

| On a computer | On a phone | What it does |
| --- | --- | --- |
| Drag | Drag with one finger | Move round the city |
| Scroll | Pinch | Zoom in and out |
| Click a name | Tap a name | Fly to that place and read about it |
| **Hide names** button | **Hide names** button | Clear the names off the map |
| **Menu** button | **Menu** button | Jump to any landmark and see your collection |

To see the city at another hour, add `?hour=` to the address. For example, [pragyaangaur.dev/Rome/?hour=13](https://pragyaangaur.dev/Rome/?hour=13) always shows Rome at one in the afternoon.

## Where to go first

These 15 places have their own card. Open the **Menu** to fly straight to any of them.

| Place | What to look for |
| --- | --- |
| Colosseum | Three rings of arches. At night it is floodlit |
| Trevi Fountain | Press **Throw a coin** on its card |
| Sistine Chapel | Press **Watch the chimney** and wait for the smoke |
| St Peter's Basilica | Michelangelo's dome and the oval piazza |
| Pantheon | The dome in the middle of the old town |
| Castel Sant'Angelo | Hadrian's round tomb by the river |
| Piazza Navona | A piazza that keeps the shape of a Roman stadium |
| Roman Forum and Circus Maximus | The open ground between the Vittoriano and the Colosseum |
| Spanish Steps, Campo de' Fiori, Trastevere, Termini, Villa Borghese, Vittoriano | The rest of the walk |

## By day and by night

| By day | At night |
| --- | --- |
| ![The whole model by day](docs/images/map_day.jpg) | ![The whole model at night](docs/images/map_night.jpg) |

The sun moves with the real time in Rome, so the shadows turn during the day. After sunset, the sky turns blue and the street lamps come on. Windows light up across the city, and the Colosseum and St Peter's are floodlit. The temperature and the sky come from Open-Meteo every ten minutes, and when it rains in Rome it rains on the model too.

![The Colosseum at night](docs/images/night_colosseum.jpg)

## The city

| | |
| --- | --- |
| ![Colosseum](docs/images/iso_colosseum.jpg) | ![St Peter's Basilica](docs/images/iso_stpeters.jpg) |
| The Colosseum and the Palatine pines | St Peter's Basilica and its colonnade |
| ![Pantheon](docs/images/iso_pantheon.jpg) | ![Castel Sant'Angelo](docs/images/iso_castel.jpg) |
| The Pantheon in the old town | Castel Sant'Angelo and the Tiber |
| ![Tiber Island](docs/images/iso_tiber.jpg) | ![Termini](docs/images/iso_termini.jpg) |
| Tiber Island and Trastevere | Termini station and its tracks |

Trams run along the real tram lines, cars drive the main roads, and gulls circle overhead. Stone pines fill the parks, because they are what makes the Roman skyline.

## Secrets

There are a few things hidden in the map, and the **Menu** keeps a collection of the ones you find. Some of them are listed here, and the rest you have to find yourself.

- Throw one, two or three coins in the Trevi Fountain. Each number means something different.
- Watch the Sistine Chapel chimney. Most of the time the smoke is black.
- Visit the Pantheon while it is raining in Rome.
- Type `spqr` on a keyboard.

## How close is it to the real Rome?

The layout is the part to trust. Here is an honest account of the rest.

- **The positions and shapes are real.** Every building outline, road, river bank and park comes from OpenStreetMap, so distances and directions match the city.
- **Many heights are guesses.** About one building in five in OpenStreetMap has a height or a floor count. The rest get a plausible height for the old town, between 12 and 22 metres.
- **The colours are styled.** Walls use the ochre, cream and pink of Roman plaster and roofs use terracotta, but each building gets its colour at random. Windows are drawn on every wall and do not match the real windows.
- **Only a few landmarks are modelled by hand.** The Colosseum, the dome of St Peter's and the dome of the Pantheon were built by hand. Every other building, churches included, is its outline pushed up to its height, so you will not see domes, towers or pitched roofs.
- **The traffic is simulated.** Trams, cars and gulls move along real lines and roads, but they are not tracking any real vehicle. The time of day and the weather are the only live data.

## Build your own city

The same method works for any city that OpenStreetMap covers well. Download an area from the Overpass API into `raw/rome.json` and run the script. It projects everything onto a flat grid in metres and writes `data/rome.json`, which the page loads.

```
python3 tools/build_data.py raw/rome.json data/rome.json
```

To move it to another city, change the origin `LAT0` and `LON0` in both `tools/build_data.py` and `main.js`, change the landmark list at the top of `main.js`, and pick a palette that fits. The easiest way is to point an AI coding agent at this repository, tell it the city you want, and let it adapt the scripts. If you build one, open an issue with a picture so it can be linked here.

## By the numbers

| | |
| --- | --- |
| Area | about 5.2 by 5.2 km of central Rome |
| Buildings | about 17,600 |
| Roads and paths | about 29,000 |
| Parks and gardens | about 1,700 |
| Stone pines | one for roughly every 500 square metres of park |
| Landmarks with a card | 15 |
| Download size | about 1.8 MB of map data, compressed |

## How it was made

The map data is one Overpass API query over central Rome for buildings, roads, water, parks, railways and tram lines. A Python script turns that into a compact list of shapes in metres around Piazza Venezia. In the browser, three.js extrudes every building to its height and joins them all into a single mesh, so the whole city draws in a few calls. A shader paints windows on the walls and lights some of them at night. The camera is a fixed isometric view, like an illustrated map. The sun's position comes from the date and time in Rome.

```
index.html          page and interface
main.js             the 3D model, lighting, traffic and secrets
style.css           cards, buttons and the mobile layout
data/rome.json      the map data the page loads
tools/build_data.py turns an Overpass download into data/rome.json
docs/images/        the pictures in this README
```

## Licence and credits

The code and documentation are under the [MIT License](LICENSE). Map data is © OpenStreetMap contributors and is available under the Open Database License, so keep this credit when you share the map or anything built from it. Weather comes from [Open-Meteo](https://open-meteo.com). The model is drawn with [three.js](https://threejs.org). The idea of a small live model of a real place comes from [Tiny SFO](https://tinysfo.com) by Eliot Hertenstein.
