# Rome in a Day

A tiny model of modern Rome that you can fly around in your browser, built from OpenStreetMap.

Live at https://pragyaangaur.dev/Rome/

The map covers about five by five kilometres of central Rome, from the Vatican to Termini and from Villa Borghese to the Aventine. Every building, street, park and stretch of the Tiber comes from OpenStreetMap. The light follows the real time in Rome and the weather is live from Open-Meteo. Trams, cars and gulls are simulated. Add `?hour=13` to the address to see the city at another hour.

## Rebuilding the data

Download an Overpass dump of the area into `raw/rome.json`, then run the script below. It writes `data/rome.json`, which the page loads.

```
python3 tools/build_data.py raw/rome.json data/rome.json
```

## Credits

Map data is © OpenStreetMap contributors and is available under the ODbL. Weather comes from Open-Meteo. The page uses three.js.
