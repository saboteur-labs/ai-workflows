# Scaffolding a code-CAD project

Load this when a project has no CAD setup yet, or is missing one of the pieces
below. It describes the layout of a build123d enclosure project that has reached
printed, fitted hardware, generalised. Build the pieces in the order given, one at a
time, each working before the next. Agree each with the user: the parameters and
the frozen values in particular are design decisions, not scaffolding.

## Layout

```
cad/
  CLAUDE.md          agent instructions: commands, frozen values, rules, the loop
  README.md          file table, gate thresholds, open items, hardware record
  requirements.txt   the full pinned tree, not just the direct dependencies
  presets.json       named parameter sets
  params.py          defaults, the frozen dict, the preset loader
  model.py           geometry: one function per part, and PARTS = {name: fn}
  build.py           export STL/STEP per preset; refuses invalid solids
  scenes.py          what each viewing scene contains (render.py reads it)
  render.py          copied from this skill's scripts/
  gate.py            the regression gate
  fit_check.py       does the part that must fit, fit?   (when something must fit)
  plate.py           print-oriented parts on a plate, as 3MF
  out/               build output; gitignored
```

Name things after the project. Keep one module per job: the gate, the fit check
and the renderer all import the model; nothing imports them.

## The pieces

**`requirements.txt`: pin everything.** Freeze the whole resolved tree once the
first part builds. OCP releases change API (`TopoDS.Shell_s` became
`TopoDS.Shell` in OCP 8) and boolean results, so an unpinned rebuild can move
geometry with no code change.

**`params.py`: parameters, presets and frozen values.** One dataclass of
defaults; presets are partial overrides loaded from `presets.json`; command-line
`--set K=V` overrides on top, JSON-parsed. A `FROZEN` dict holds every value
calibrated on printed hardware. Loading a preset whose frozen value differs
raises an exception unless the caller passes an explicit recalibration flag.
Unknown keys warn, so a renamed parameter is noticed.

Before anything is printed, nothing is frozen. After the first print that fits,
ask the user which values that print calibrated (slide clearances, snap beads,
lip widths) and freeze them.

**`model.py`: geometry.** Pure functions from params to build123d `Part`s, plus
`PARTS = {"name": fn}` and an `assembly(p)` that places the parts as they mate.
Add supports after cavity cuts.

**`build.py`: export, and refuse.** Exports each part to `out/<preset>/`, and
exits non-zero if `shape.is_valid` is false. Print each part's bounding box and
volume, so a run doubles as a quick check.

**`scenes.py`: the scene contract** that `render.py` (and a viewer, if the
project uses one) reads:

```python
def load(preset: str, sets: list[str]) -> Params: ...      # sets: "K=V" strings
def default_scene(p) -> str: ...                            # e.g. p.PART
def build_scene(p, scene: str, **options) -> list[SceneObject]: ...
# SceneObject: .shape (build123d Shape), .name, .colour (CSS or None), .alpha
```

Scenes are every part name, plus an assembly, plus a fit scene that shows the
thing that must fit (a board, a face model) inside the part, with the part at
alpha below 0.5 so it draws as edges. Options are project-specific, for example
`closed_lid=True` to seat a lid instead of lifting it. Raw OCP shapes go in as
`Shape.cast(topods_shape)`.

**`render.py`.** Copy `scripts/render.py` unchanged. If the project needs a change
to the renderer itself, make it in the skill's copy too, so the next project gets it.

**`gate.py`: the regression gate.** Every geometry change must either pass it or
be approved by the user as deliberate. Two kinds:

- *A port from another tool* (OpenSCAD, say): compare each preset × part against
  the reference tool's output. Symmetric-difference volume under a threshold
  (1 mm³ has worked for enclosures whose smallest feature is ~9 mm³), bounding box
  within 0.02 mm, and watertight. Render the reference at high facet counts so the
  diff measures geometry, not faceting. Mirror every intended change in both
  sources until the reference is retired.
- *An original design:* compare against an approved baseline file of volume,
  bounding box and validity per preset × part, using the same thresholds. A run
  that moves a value fails; `gate.py --approve` rewrites the baseline only after
  the user approves the change. **This variant has not been built and used yet:**
  treat its first project as its test, and record what changed in this file.

Whichever kind: prove the gate can fail. Plant a known defect (put an old bug back,
shift a feature 1 mm), confirm the gate fails, and record the planted case in the
README.

**`fit_check.py`: when something must fit.** Place the fitted object (a board
STL, a face or head model, a mating part) exactly as the fit scene places it, then
measure: sample points over its surface, classify them against each solid, and
report penetration depth; for closed meshes also the exact overlap volume
(manifold3d). FAIL above a contact threshold (0.05 mm has worked, so resting on
a ledge reads as contact, not collision), and when the object sticks out past the
outer envelope. Report the clearance that matters (board top to lid underside).
Plant failures here too: raise or shift the object past a wall and confirm FAIL.
Note the limit: this checks the seated position, not the path in.

Where the fitted object comes from bounds what a fit check can claim. A vendor
STL that doesn't match the real board gets the preset skipped with the reason
written down, not checked against the wrong model. A model built from datasheet
heights says so, and its tall parts get measured before a gap is trusted.

**`plate.py`: printing.** Lay parts out print-oriented on the printer's plate as
3MF; refuse invalid solids; flag parts with little bed contact. Keep slicer
presets in the repo with a check that they still match what is installed. Print
settings that move X/Y edges (line width, X/Y and elephant-foot compensation, wall
order, seam) are part of the calibration: treat a change to one like a change to a
frozen value.

## `cad/CLAUDE.md`

Keep it under the project's instruction-file limit (1,000 words is a sensible
ceiling for an area file). Sections, in this order:

1. What the parts are and how they mate, in a paragraph.
2. Setup and the gate: the venv, the pin, the gate command and its pass line.
3. The loop with this project's commands, and when to render what.
4. Fit: where fitted models live, the fit command, the FAIL rule, its limits.
5. Printing: the plate command, material, profile.
6. Rules: the frozen values by name, fail loudly, the gate, project gotchas.

History goes in the README, not here: dated print results, open items, why a
preset exists. The instruction file holds what an agent needs every time.

## README hardware record

The README ends with a hardware record, newest first. Each entry is dated and
says what was printed, on which profile and material, and what the user reported.
A cause goes in only once a test has shown it; until then, write "untested" and
the test that would settle it.
