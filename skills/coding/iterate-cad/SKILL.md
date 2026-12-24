---
name: iterate-cad
description: >
    Iterate on a parametric CAD design in Python (build123d, or raw OCP) one change
    at a time: change a parameter or the geometry, run the project's
    gate, render the result to PNG and look at it, check fit, plate for printing,
    and record what the printed part did. Use this skill when changing a model in a
    code-CAD project, when asked "does it fit", "show me the part", "render it",
    "try a bigger clearance", "make the lid snug", or "it printed and X didn't fit",
    and when starting a new code-CAD project ("set up CAD for this", "scaffold the
    enclosure", "port this from OpenSCAD"). Ships render.py, which draws a scene to
    a PNG sheet with section cuts, so the agent sees what it changed instead of
    reasoning from numbers alone. Not for slicing, firmware, or CAD in GUI tools.
license: MIT
compatibility: >
    Python 3.10+ with build123d, numpy and Pillow; trimesh only for section cuts
    through imported meshes. No GPU or display needed. Raw OCP shapes render once
    wrapped with build123d's Shape.cast(); CadQuery is untested.
metadata:
    author: saboteur-labs
    version: "0.1"
    context-budget: low
    interfaces: cli, ide
    review-by: 2027-06-23
verified-against:
    - url: https://github.com/gumyr/build123d
      date: 2026-12-23
      note: scripts/render.py run against build123d 0.13.0 on OCP 8.0.1.1, macOS arm64
---

# iterate-cad

You change a code-CAD model in small, checked steps, and you look at every change
before calling it done. A number from a check says how much; a render shows where.

## Find the project's setup first

Read the CAD directory's instruction file (`cad/CLAUDE.md`, or wherever the root
`CLAUDE.md` points). It names the project's commands for each step below, its
**frozen values**, and its gate. Use those commands, not the generic ones here.

If the project has no CAD setup yet, read `references/scaffold.md` and set one up
with the user before changing any geometry.

If the project has no `render.py`, copy `scripts/render.py` from this skill into the
CAD directory and write the `scenes` module it reads (contract in the script's
docstring and in `references/scaffold.md`). Tell the user you added it.

## The loop

One change per pass:

1. **Change.** Try a parameter with an override (`--set K=V`) before saving it to a
   preset. A geometry edit goes in the model module, and in the reference source
   too if the project is a port that is still gated against it.
2. **Gate.** Run the project's gate. A change that moves the gate is either a bug or
   a deliberate geometry change the user approves; never update a baseline or
   reference to make a gate pass without that approval.
3. **Look.** `python render.py PRESET [SCENE]`, then read the PNG it prints. Check
   the thing you changed is where you meant it, and nothing else moved.
4. **Fit.** Run the project's fit check for any preset with a part that must fit
   (a board, a face, a mating part).
5. **Print.** Plate it with the project's plate tool. Printing is the user's step.
6. **Record.** When the user reports a print, add a dated entry to the project's
   hardware record (format below).

## When to render what

- **After any geometry change**: render the changed part, default views.
- **Near a clearance, a lid, a post or a mating face**: render a section through it
  (`--section X=0`, `Y=…`, `Z=…`), with mating parts seated. Outside views cannot
  show a gap; cut faces are orange.
- **When the underside matters** (a mounting face, anything cut from below): offer
  `--views iso,iso-under`. It is not in the default set.
- Tiles default to 360 px. Use `--size 720` only when a detail is too small to judge.
- When a check fails, render the failing preset before proposing a fix.

## Recording a print

The hardware record lives in the CAD directory's README, newest first:

```markdown
- **YYYY-MM-DD — <preset or part>.** <profile and material>. <what fit and what
  didn't, as the user reported it>. <what was changed in response, if anything>.
```

Record what the user observed. If a cause is not yet tested, say so and name the
test that would settle it ("whether the shorter bead is why is untested; an A/B
plate of EW vs NS would settle it").

## Rules

- **Frozen values are frozen.** Values calibrated on printed hardware (clearances,
  snap beads, slide fits) change only on an explicit recalibration request:
  changing one obsoletes every part already printed.
- **Fail loudly.** Keep the project's refusal of invalid solids and its frozen-value
  check. Never catch and continue past either.
- **Pin the kernel.** OCP versions change API and boolean results. Don't upgrade
  build123d or OCP as a side effect of other work.
- **A render is not a measurement.** Read sizes from the check tools or the
  model's bounding box, not by eye from a PNG; the scale bar is for orientation.

## Gotchas

- build123d's `Rot(x, y, z)` does not apply rotations in OpenSCAD's
  `rotate([x, y, z])` order. In a port, wrap OpenSCAD rotations in one helper.
- Solids that meet edge to edge or at a single vertex come out non-manifold. A
  watertight check catches it; a render usually doesn't.
- Add supports (ledges, ribs, posts) after the cavity cut, or the cut removes them.
- A fit check of the seated position says nothing about the path in: a part can sit
  correctly and still be impossible to insert. Check the insertion path separately
  when a part goes in at an angle or past an overhang.
- In the Claude Code sandbox, `pip install` can fail TLS;
  `pip install --use-deprecated=legacy-certs` has worked.
