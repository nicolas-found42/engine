# Reference

Reference describes each public export. It does not teach; every entry links to the [concept](learn.html) behind it.

### Entry points

- [Engine registry](reference/engine-registry.html) — module order and id lookup.
- [Engine module](reference/engine-module.html) — `meta`, `create()` and the returned engine object.
- [Kit geometry](reference/kit-geometry.html) — primitives, fasteners and disposal.
- [Kit materials](reference/kit-materials.html) — PBR factories and texture helpers.
- [Kit part registry](reference/kit-parts.html) — parts, cutaway and explode state.
- [QA library](reference/qa-lib.html) — headless harness helpers.
- [QA automation API](reference/qa-api.html) — the frozen-time browser surface.
- [Package scripts](reference/package-scripts.html) — commands and the deploy workflow.

### Coverage

The build checks both directions: every public export has one entry, and every entry names a public export. A rename in the source fails the docs build until the entry is updated.
