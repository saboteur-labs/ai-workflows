"""
Render a CAD scene to a PNG contact sheet: images an agent can look at, made without a
viewer, GPU or display. Shipped by the iterate-cad skill; copy it into the project's CAD
directory next to the scenes module it reads.

  python render.py PRESET [SCENE]                        # iso/top/front/right
  python render.py PRESET SCENE --section X=0            # cut away x > 0; cut faces orange
  python render.py PRESET SCENE --views iso,iso-under --size 720
  python render.py PRESET SCENE --option closed_lid=true # passed to build_scene()

The project supplies a scenes module (default `scenes`, beside this file) with:

  load(preset: str, sets: list[str]) -> params       # sets are the --set K=V strings
  default_scene(params) -> str
  build_scene(params, scene: str, **options) -> list  # objects with .shape (build123d),
                                                      # .name, .colour (CSS or None), .alpha

Views: iso, top, front, right, back, left, bottom, iso-under (from below and behind).
--section X|Y|Z=<mm> removes the half facing that axis's default view (X: x > v, seen
from the right; Y: y < v, seen from the front; Z: z > v, seen from the top) and
defaults the views to that one plus iso.

Objects with alpha below 0.5 are drawn as edges only, so what is inside them shows --
except with --section, where everything is solid and the cut shows the inside. Every
tile shares one scale; the bar in each tile gives it in mm. Imported meshes (one face,
no B-rep edges, e.g. an STL) are drawn without edges and cut as meshes (needs trimesh).

Output: out/renders/<preset>-<scene>[-<section>].png under the current directory, or
--out. Needs build123d, numpy and Pillow; trimesh only for sections through meshes.
"""
import argparse, importlib, json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageColor
from build123d import Box, Pos, GeomType

VIEWS = {"iso": (-45, 30), "top": (0, 90), "front": (0, 0), "right": (-90, 0),
         "back": (180, 0), "left": (90, 0), "bottom": (0, -90), "iso-under": (135, -30)}
DEFAULT_VIEWS = ["iso", "top", "front", "right"]
SECTION_VIEW = {"X": "right", "Y": "front", "Z": "top"}
DEFAULT_COLOUR = "#d9d1bf"
CUT_COLOUR = "#ff8c1a"
EDGE_COLOUR = (40, 40, 40)
GHOST_ALPHA = 0.5
SS = 2                                   # supersampling factor


# ---------------------------------------------------------------- geometry ----

def section_box(axis, value, bb):
    """A box covering the kept half of the scene's bounding box."""
    lo, hi = np.array(bb[0]) - 5, np.array(bb[1]) + 5
    i = "XYZ".index(axis)
    if axis == "Y":
        lo[i] = value                    # keep y >= v (the -Y half faces the front view)
    else:
        hi[i] = value                    # keep x <= v / z <= v
    size, centre = hi - lo, (hi + lo) / 2
    return Pos(*centre) * Box(*size)


def mesh_of(shape, tol):
    if not shape.faces():                        # an object the section cut away entirely
        return np.zeros((0, 3)), np.zeros((0, 3), int)
    v, f = shape.tessellate(tol, 0.2)
    return np.array([[p.X, p.Y, p.Z] for p in v], float), np.array(f, int).reshape(-1, 3)


def edges_of(shape):
    lines = []
    for e in shape.edges():
        n = 2 if e.geom_type == GeomType.LINE else 24
        lines.append(np.array([[q.X, q.Y, q.Z] for q in (e @ t for t in np.linspace(0, 1, n))]))
    return lines


def clip_mesh(V, F, axis, value):
    """Drop the removed half of a mesh (imported STLs, which aren't solids build123d can cut)."""
    import trimesh.intersections as ti
    i = "XYZ".index(axis)
    normal = np.zeros(3)
    normal[i] = 1.0 if axis == "Y" else -1.0          # slice keeps the side the normal points to
    origin = np.zeros(3); origin[i] = value
    V2, F2, _ = ti.slice_faces_plane(V, F, normal, origin)
    return V2, F2


def prepare(objs, section, tol):
    """[(V, F, cap_mask, edges, colour rgb, ghost)] for every scene object."""
    out = []
    bb = None
    if section:
        lo = np.min([[o.shape.bounding_box().min.X, o.shape.bounding_box().min.Y,
                      o.shape.bounding_box().min.Z] for o in objs], axis=0)
        hi = np.max([[o.shape.bounding_box().max.X, o.shape.bounding_box().max.Y,
                      o.shape.bounding_box().max.Z] for o in objs], axis=0)
        bb = (lo, hi)
    for o in objs:
        rgb = ImageColor.getrgb(o.colour or DEFAULT_COLOUR)
        ghost = o.alpha < GHOST_ALPHA and not section   # a section shows insides by cutting
        is_mesh = len(o.shape.edges()) == 0          # an imported STL: one triangulated face
        shape = o.shape
        if section and not is_mesh:
            shape = shape & section_box(*section, bb)
        V, F = mesh_of(shape, tol)
        if section and is_mesh:
            V, F = clip_mesh(V, F, *section)
        cap = np.zeros(len(F), bool)
        if section and not is_mesh and len(F):
            i, v = "XYZ".index(section[0]), section[1]
            cap = np.all(np.abs(V[F][:, :, i] - v) < 1e-4, axis=1)
        out.append((V, F, cap, [] if is_mesh else edges_of(shape), rgb, ghost, o.name))
    return out


# ---------------------------------------------------------------- drawing -----

def view_matrix(az, el):
    a, e = np.radians(az), np.radians(el)
    rz = np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]])
    rx = np.array([[1, 0, 0], [0, np.cos(e), -np.sin(e)], [0, np.sin(e), np.cos(e)]])
    return rx @ rz                       # view space: x right, y depth (away), z up


def extent(prepared, R):
    pts = [V @ R.T for V, F, *_ in prepared if len(F)]
    pts += [l @ R.T for p in prepared for l in p[3]]
    P = np.vstack(pts)
    return P[:, [0, 2]].min(0), P[:, [0, 2]].max(0)


def raster(img, zbuf, tri, depth, colour, tie):
    """Fill one triangle (pixel coords) into img/zbuf where it is nearer. Within `tie` mm
    the later object wins, so a highlight object drawn exactly over another shows."""
    h, w = zbuf.shape
    x0, y0 = np.floor(tri.min(0)).astype(int)
    x1, y1 = np.ceil(tri.max(0)).astype(int)
    x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, w - 1), min(y1, h - 1)
    if x1 < x0 or y1 < y0:
        return
    (ax, ay), (bx, by), (cx, cy) = tri
    den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if abs(den) < 1e-12:
        return
    xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
    l0 = ((by - cy) * (xs - cx) + (cx - bx) * (ys - cy)) / den
    l1 = ((cy - ay) * (xs - cx) + (ax - cx) * (ys - cy)) / den
    l2 = 1 - l0 - l1
    inside = (l0 >= -1e-6) & (l1 >= -1e-6) & (l2 >= -1e-6)
    if not inside.any():
        return
    z = l0 * depth[0] + l1 * depth[1] + l2 * depth[2]
    sub = zbuf[y0:y1 + 1, x0:x1 + 1]
    m = inside & (z < sub + tie)
    sub[m] = z[m]
    img[y0:y1 + 1, x0:x1 + 1][m] = colour


def draw_lines(img, zbuf, pts, depth, colour, eps, width):
    """Depth-tested polyline: a pixel is drawn where the line is not behind a surface."""
    h, w = zbuf.shape
    for (p, q), (dp, dq) in zip(zip(pts[:-1], pts[1:]), zip(depth[:-1], depth[1:])):
        n = int(max(abs(q - p))) + 2
        t = np.linspace(0, 1, n)
        xy = p + (q - p) * t[:, None]
        d = dp + (dq - dp) * t
        for ox in range(width):
            for oy in range(width):
                x = (xy[:, 0] + ox - width // 2).astype(int)
                y = (xy[:, 1] + oy - width // 2).astype(int)
                ok = (x >= 0) & (x < w) & (y >= 0) & (y < h)
                x, y, dd = x[ok], y[ok], d[ok]
                vis = dd <= zbuf[y, x] + eps
                img[y[vis], x[vis]] = colour


def nice_bar(mm_wide):
    for L in (100, 50, 20, 10, 5, 2, 1, 0.5):
        if L <= mm_wide * 0.3:
            return L
    return 0.5


def render_view(prepared, az, el, size, scale, lo_hi, tie):
    R = view_matrix(az, el)
    S = size * SS
    lo, hi = lo_hi
    off = (S - (hi - lo) * scale * SS) / 2
    light = np.array([-0.35, -1.0, 0.55]); light /= np.linalg.norm(light)

    def to_px(P):
        xy = (P[:, [0, 2]] - lo) * scale * SS + off
        xy[:, 1] = S - xy[:, 1]
        return xy

    img = np.full((S, S, 3), 255, np.uint8)
    zbuf = np.full((S, S), np.inf)
    for V, F, cap, edges, rgb, ghost, _ in prepared:
        if ghost or not len(F):
            continue
        P = V @ R.T
        px = to_px(P)
        tri = P[F]
        n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
        shade = 0.35 + 0.65 * np.abs(n @ light)
        base = np.array(rgb, float)
        cut = np.array(ImageColor.getrgb(CUT_COLOUR), float)
        for k in range(len(F)):
            c = (cut if cap[k] else base) * shade[k]
            raster(img, zbuf, px[F[k]], P[F[k], 1], np.clip(c, 0, 255).astype(np.uint8), tie)
    eps = max(0.15, 1.5 / (scale * SS))
    for V, F, cap, edges, rgb, ghost, _ in prepared:
        colour = tuple(int(c * 0.6) for c in rgb) if ghost else EDGE_COLOUR
        for line in edges:
            P = line @ R.T
            draw_lines(img, zbuf, to_px(P), P[:, 1], colour, eps, SS)
    im = Image.fromarray(img).resize((size, size), Image.LANCZOS)
    return im, R


def annotate(im, title, scale, R):
    d = ImageDraw.Draw(im)
    size = im.size[0]
    d.text((6, 4), title, fill=(0, 0, 0))
    L = nice_bar(size / scale)
    bar = L * scale
    y = size - 12
    d.line([(8, y), (8 + bar, y)], fill=(0, 0, 0), width=2)
    for x in (8, 8 + bar):
        d.line([(x, y - 4), (x, y + 4)], fill=(0, 0, 0), width=1)
    d.text((12 + bar, y - 6), f"{L:g} mm", fill=(0, 0, 0))
    ox, oy = size - 30, size - 30          # axis triad: projected world axes
    for i, (name, col) in enumerate((("X", (200, 0, 0)), ("Y", (0, 150, 0)), ("Z", (0, 0, 200)))):
        v = R[[0, 2], i] * np.array([1, -1]) * 18
        if np.hypot(*v) < 3:
            d.text((ox - 4 + 10 * i - 10, oy + 14), name.lower(), fill=col)   # along the view axis
            continue
        d.line([(ox, oy), (ox + v[0], oy + v[1])], fill=col, width=2)
        d.text((ox + v[0] * 1.15 - 3, oy + v[1] * 1.15 - 5), name, fill=col)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("preset")
    ap.add_argument("scene", nargs="?")
    ap.add_argument("--scenes", default="scenes", help="the project's scenes module (default: scenes)")
    ap.add_argument("--set", action="append", help="parameter override K=V, passed to load()")
    ap.add_argument("--option", action="append", help="K=V passed to build_scene(), JSON value")
    ap.add_argument("--views", help=f"comma-separated, from: {', '.join(VIEWS)}")
    ap.add_argument("--size", type=int, default=360, help="tile size in px (default 360)")
    ap.add_argument("--section", help="AXIS=mm, e.g. X=0 or Z=8.5")
    ap.add_argument("--tol", type=float, default=0.05, help="tessellation tolerance, mm")
    ap.add_argument("--out")
    a = ap.parse_args()

    sys.path.insert(0, os.getcwd())
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    sc = importlib.import_module(a.scenes)
    p = sc.load(a.preset, a.set or [])
    scene = a.scene or sc.default_scene(p)
    options = {}
    for kv in a.option or []:
        k, v = kv.split("=", 1)
        try:
            options[k] = json.loads(v)
        except json.JSONDecodeError:
            options[k] = v
    section = None
    if a.section:
        m = re.fullmatch(r"([XYZxyz])=(-?[\d.]+)", a.section)
        if not m:
            raise SystemExit("--section takes AXIS=mm, e.g. X=0")
        section = (m.group(1).upper(), float(m.group(2)))
    views = (a.views.split(",") if a.views else
             [SECTION_VIEW[section[0]], "iso"] if section else DEFAULT_VIEWS)
    bad = [v for v in views if v not in VIEWS]
    if bad:
        raise SystemExit(f"unknown view(s) {bad}; have: {', '.join(VIEWS)}")

    objs = sc.build_scene(p, scene, **options)
    prepared = prepare(objs, section, a.tol)
    if not any(len(F) for V, F, *_ in prepared):
        raise SystemExit("nothing left to draw (is the section plane outside the scene?)")

    fits = {}
    for v in views:
        lo, hi = extent(prepared, view_matrix(*VIEWS[v]))
        fits[v] = (lo, hi)
    scale = min(a.size * 0.86 / max(hi - lo) for lo, hi in fits.values())   # px per mm, shared

    tiles = []
    for v in views:
        im, R = render_view(prepared, *VIEWS[v], a.size, scale, fits[v], a.tol * 1.5)
        annotate(im, f"{a.preset} {scene} {v}" + (f"  section {a.section}" if section else ""),
                 scale, R)
        tiles.append(im)

    cols = min(len(tiles), 2 if len(tiles) == 4 else 3)
    rows = -(-len(tiles) // cols)
    legend = [(o[6] + (" (edges only)" if o[5] else "") + ("" if len(o[1]) else " (cut away)"), o[4])
              for o in prepared]
    if section:
        legend.append(("cut face", ImageColor.getrgb(CUT_COLOUR)))
    leg_h = 14 * len(legend) + 6 if len(legend) > 1 else 0
    sheet = Image.new("RGB", (cols * a.size, rows * a.size + leg_h), (255, 255, 255))
    for k, im in enumerate(tiles):
        sheet.paste(im, ((k % cols) * a.size, (k // cols) * a.size))
    d = ImageDraw.Draw(sheet)
    for k, (name, rgb) in enumerate(legend if leg_h else []):
        y = rows * a.size + 3 + 14 * k
        d.rectangle([6, y + 2, 16, y + 11], fill=rgb, outline=(0, 0, 0))
        d.text((22, y), name, fill=(0, 0, 0))
    for c in range(1, cols):
        d.line([(c * a.size, 0), (c * a.size, rows * a.size)], fill=(200, 200, 200))
    for r in range(1, rows):
        d.line([(0, r * a.size), (cols * a.size, r * a.size)], fill=(200, 200, 200))

    tag = f"-{section[0]}{section[1]:g}" if section else ""
    out = a.out or os.path.join("out", "renders", f"{a.preset}-{scene}{tag}.png")
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    sheet.save(out)
    print(f"{scene}: {', '.join(o.name for o in objs)} | {', '.join(views)} | "
          f"{1 / scale:.3f} mm/px -> {out}")


if __name__ == "__main__":
    main()
