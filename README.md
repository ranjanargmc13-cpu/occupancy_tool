# Target Occupancy Calculator

A browser tool that combines a drug's binding affinities with its clinical exposure to compute
how much of each target is actually occupied in patients, compares two drugs to show which
targets separate them, and sets the result against what patients reported in trials.

**Status:** in development. Numbers are sourced but not independently verified; see *Limitations*.

## Why

Published potency values say how tightly a drug binds a protein. They do not say whether enough
free drug reaches that protein at a clinical dose. Most of a drug in plasma is bound to protein
and cannot engage anything — for abemaciclib that is roughly a thirtyfold correction — and the
correction is often skipped.

This computes fractional occupancy properly:

```
occupancy = C_free / (C_free + Kd)
C_free    = (Cmax_ng/mL / MW x 1000 x accumulation ratio) x (1 - PPB/100) x local multiplier
```

## What it does

- **Occupancy per target**, at peak and at trough, for one drug or two.
- **Differential occupancy** between two drugs, using an occupancy floor and a fold-change
  threshold, with a refusal to give a verdict below ten profiled targets per drug.
- **Selectivity against an intended target**: the free concentration needed to reach a chosen
  occupancy of it, and what every off-target does at that exposure.
- **Measured toxicity**, from trials that posted domain-level EORTC QLQ-C30 results, with a
  negative-control domain shown alongside every comparison as a confounding floor.

## What it deliberately does not do

Occupancy is engagement, not consequence. A differentially occupied target is a candidate for
explaining a difference between two drugs, never a demonstration that it does.

## Files

| File | Contents |
|---|---|
| `index.html` | the whole tool: markup, styles, logic |
| `pro.json` | between-arm QLQ-C30 differentials, 423 rows across 64 trials and 19 agents |
| `drugs.json` | curated exposure parameters and binding profiles, plus the co-enrichment annotation |

No build step and no dependencies. Serve the folder over HTTP and open `index.html`.
Opening it directly from the filesystem will not work, because the browser blocks the data files.

## Data sources

**Binding affinities** — Klaeger S. *et al.* The target landscape of clinical kinase drugs.
*Science* 358, eaan4368 (2017). doi:10.1126/science.aan4368. Apparent Kd from kinobeads
competition binding in a four-cell-line lysate mix; high-confidence targets only. The
co-enrichment annotation is the same paper's Target Annotation table, which flags 189 proteins
as possibly co-purifying with a true target rather than bound by the drug.

**Exposure parameters** — product labels and FDA clinical pharmacology reviews, section 12.3.
Each drug in `drugs.json` carries a note recording which value was used and why.

**Patient-reported outcomes** — ClinicalTrials.gov posted results (public domain). Only trials
reporting domain-level EORTC QLQ-C30 scores are included, which is a minority of those that
collected the instrument. Non-QLQ-C30 instruments are excluded; comparisons are classified as
placebo-controlled, matched-backbone or confounded.

## Limitations

- Only plasma free concentration is modelled. Tissue partitioning is handled by a blunt
  multiplier, and there is no per-target intracellular correction.
- Competition-binding Kd, enzymatic IC50 and cellular EC50 are different quantities. The tool
  records which was entered and refuses a comparison between two drugs that disagree, but it
  cannot detect a mislabelled value.
- Active metabolites are excluded unless folded into Cmax by hand.
- Cross-trial comparison of patient-reported outcomes is confounded by population, backbone
  regimen and assessment window. The negative-control floor detects trial-level differences in
  general distress; it does not detect mismatched backbones or differing assessment timing,
  which are reported separately.
- The number of differentially occupied targets depends on three choices — which exposure
  values, which confidence tier of binding calls, and how co-enriched proteins are handled.
  All three are adjustable in the interface rather than fixed.

## Licence

To be decided.

## Citation

To be added.
