# Inspect a broadcast session

Unzip the reproduction kit and run `node verify.mjs developer-demonstration.json` in that directory with Node.js 18 or later. There are no external packages. Replace the filename with a JSON downloaded from the lab to check a local session. The bundled example is a real browser-driven developer exercise with its source identified on a separate copy. It contains no 2025 classroom records.

The verifier reads versioned configuration snapshots, checks event order and continuity, and calculates the outcome of each test using engine.mjs. CSV is the event projection. JSON also preserves rubric entries, attempts, explanations, saved trials and the final configuration. Unreviewed rubric items are absent. A reviewed zero is explicit. Task-specific hints and accessibility changes have different support categories. Timing measures elapsed browsing time, including idle time. The verifier does not assess the quality of an explanation.

The conceptual model uses decimal Mb/s. Demand = 1.10 × (video target + audio target). Effective capacity = specified capacity × condition. The illustrative costs are equipment credits. The standard encoder is limited to 720p. Only a compatible complete path can deliver a picture. The model excludes packet loss simulation, codec benchmarks and external services. All data stays in page memory unless a visitor explicitly saves or downloads a copy. Review free text before sharing. Local browser storage is not encrypted by this application.

## Recomputing the two recorded examples

The original example uses learning-lab/1. Its result can be recomputed without assigning retrospective links between predictions, tests and ratings. The new example uses learning-lab/2 with the same broadcast/1 engine. Run both commands after unpacking the kit.

    node verify.mjs developer-demonstration.json
    node verify.mjs developer-refinement.json

The second file is a separate read-only developer exercise. Its events cover the two blank-screen cases, an unsuccessful multivariable comparison, a corrected one-variable comparison, and independent rubric decisions for two frozen designs. A prediction records its position relative to a formal test. The live system state may already have been visible. Explanations are retrospective and reference a specific test ID. Unreviewed items are absent. A zero includes a reviewer’s reason. The partial denominator includes only the reviewed criteria for the selected design.

The verifier exits with a non-zero status for an invalid file. It recomputes test results, checks event continuity, follows attempt/test/snapshot identifiers and applies the recorded activity requirements. It verifies internal consistency rather than authenticating the source of a file or grading open-ended reasoning. No external services are contacted.
