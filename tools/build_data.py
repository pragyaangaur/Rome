"""Convert a raw Overpass dump of central Rome into the compact JSON that the viewer loads."""
import json, math, sys

LAT0, LON0 = 41.8960, 12.4823  # Piazza Venezia is the origin of the local grid
MY = 111320.0
MX = 111320.0 * math.cos(math.radians(LAT0))
R = 2600  # half size in metres of the square that is kept

def xy(p):
    return (round((p["lon"] - LON0) * MX, 1), round(-(p["lat"] - LAT0) * MY, 1))

def inside(pts):
    return any(abs(x) < R and abs(y) < R for x, y in pts)

def simplify(pts, tol=0.6):
    if len(pts) < 3:
        return pts
    out = [pts[0]]
    for p in pts[1:-1]:
        if math.dist(p, out[-1]) > tol:
            out.append(p)
    out.append(pts[-1])
    return out

def stitch(ways):
    """Join open member ways into closed rings."""
    ways = [list(w) for w in ways if len(w) > 1]
    rings = []
    while ways:
        ring = ways.pop(0)
        changed = True
        while ring[0] != ring[-1] and changed:
            changed = False
            for i, w in enumerate(ways):
                if w[0] == ring[-1]: ring += w[1:]
                elif w[-1] == ring[-1]: ring += w[::-1][1:]
                elif w[-1] == ring[0]: ring = w[:-1] + ring
                elif w[0] == ring[0]: ring = w[::-1][:-1] + ring
                else: continue
                ways.pop(i); changed = True; break
        if len(ring) > 3:
            rings.append(ring)
    return rings

def height(t):
    for k in ("height", "building:height"):
        if k in t:
            try: return float(t[k].replace("m", "").strip())
            except ValueError: pass
    if "building:levels" in t:
        try: return float(t["building:levels"].split(";")[0]) * 3.4 + 1.5
        except ValueError: pass
    return None

ROADW = {"motorway": 14, "trunk": 13, "primary": 12, "secondary": 10, "tertiary": 8, "residential": 6,
         "unclassified": 6, "living_street": 5, "pedestrian": 6, "service": 4, "footway": 2.2,
         "path": 2, "steps": 2.5, "cycleway": 2, "track": 3}

def main(src, dst):
    els = json.load(open(src))["elements"]
    out = {"buildings": [], "roads": [], "water": [], "parks": [], "rails": [], "trams": []}
    seen = set()
    for e in els:
        t = e.get("tags", {})
        if e["type"] == "way" and "geometry" in e:
            pts = simplify([xy(p) for p in e["geometry"]])
            if not inside(pts):
                continue
            closed = e["geometry"][0] == e["geometry"][-1]
            if "building" in t and closed:
                if e["id"] in seen: continue
                seen.add(e["id"])
                h = height(t)
                kind = t.get("building")
                church = kind in ("church", "cathedral", "basilica") or t.get("amenity") == "place_of_worship"
                out["buildings"].append([round(h, 1) if h else 0, 1 if church else 0, [c for p in pts[:-1] for c in p]])
            elif "highway" in t and t["highway"] in ROADW:
                out["roads"].append([ROADW[t["highway"]], 1 if t["highway"] in ("primary", "secondary", "tertiary", "trunk", "residential", "unclassified") else 0, [c for p in pts for c in p]])
            elif t.get("railway") == "tram":
                out["trams"].append([c for p in pts for c in p])
            elif t.get("railway") == "rail" and t.get("service") is None:
                out["rails"].append([c for p in pts for c in p])
            elif closed and (t.get("natural") == "water"):
                out["water"].append([c for p in pts[:-1] for c in p])
            elif closed and (t.get("leisure") in ("park", "garden") or t.get("landuse") in ("grass", "forest")):
                out["parks"].append([c for p in pts[:-1] for c in p])
        elif e["type"] == "relation":
            outers = [[xy(p) for p in m["geometry"]] for m in e.get("members", []) if m.get("role") == "outer" and "geometry" in m]
            for ring in stitch(outers):
                ring = simplify(ring, 1.5)
                if not inside(ring): continue
                flat = [c for p in ring[:-1] for c in p]
                if t.get("natural") == "water" or t.get("waterway"):
                    out["water"].append(flat)
                elif t.get("leisure") in ("park", "garden"):
                    out["parks"].append(flat)
                elif "building" in t:
                    out["buildings"].append([height(t) or 0, 1 if t.get("building") in ("church", "basilica") else 0, flat])
    for k, v in out.items():
        print(k, len(v))
    json.dump(out, open(dst, "w"), separators=(",", ":"))

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
