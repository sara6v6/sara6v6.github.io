# Reproducing a Reflection Studio reading

The public app loads the synthetic corpus, frozen codebook, validated candidate index and exploratory concept receipts from its own directory. It has no browser-to-model connection. JSON and CSV downloads contain only records actually filed in the browser. Built-in D04 exercise quotations and memos are withheld from the analysis export.

## Verify without a model

From the experience directory, use Python 3.12 or later. The verifier uses only the standard library and works offline. The supplied file runs unchanged.

```sh
python3 analysis/analyse.py . receipts developer-reading.json analysis-result.json
```

The same command accepts a downloaded research JSON or `developer-edition-reading.json` as its third argument. The compatibility reader recognises reflection-export/1, the frozen developer exercise envelope and the single-record edition excerpt. It derives each comparison from the judgments and the referenced receipt. In a full export it cross-checks the stored analysis. Notebook exports have a separate purpose and are rejected. Invalid documents exit with status 2 and an explanation.

The result schema is `reflection-verification/2`. Evidence can be verified, withheld by privacy policy, missing, invalid, or not applicable. D04 quotation and memo placeholders form a pair. The verifier checks their policy context and the shape of the offsets. It never reconstructs the withheld words. Label-set overlap remains computable; exact wording, memo quality and interpretive coherence cannot be assessed from these placeholders. New exports attach non-private edited segments needed for verification. A legacy edited segment with no source stays unverified. Invalid or missing evidence produces a diagnostic and suppresses the affected record’s comparisons. Missing model output stays unavailable; a recorded abstention is an empty set. Each comparison retains its intersection and union. Neither is an accuracy estimate.

## Regenerate the original synthetic inference experiment

Use a separate copy of the experience directory so the recorded edition stays intact. Obtain the model and verify SHA-256 against MODEL_PROVENANCE.json. Start a local llama.cpp server with the downloaded GGUF, 2048 context, four CPU threads, zero GPU layers, offline mode, web UI disabled and host 127.0.0.1 on port 19286. No credentials or paid provider are needed. Run from the copy:

```sh
python analysis/infer.py . /path/to/model.gguf receipts
python analysis/open_concepts.py . receipts
```

These commands overwrite the copy’s run indexes and receipts. Only supplied synthetic passages belong in this experiment. The constrained runner excludes the privacy exercise. Requests are English; translations are parallel views. Seed, temperature and schema are explicit. Wall-clock timings, tokens, request IDs and even choices can vary across runtimes. Verify the outputs and retain a new version after any new experiment.

## Two label spaces

The final CSV keeps its original columns. The legacy jaccard column describes model–reviewed overlap. Six additional columns identify the pair and the space explicitly. Blank overlap cells mean no eligible comparison or an empty union. The JSON retains exact-set status and the underlying label sets. The shared space is read from the recorded prompt schema. A model abstention is an empty set; a missing model is unavailable. Human readers could select several codes even within the six shared choices. Projection therefore changes vocabulary eligibility only. An earlier export can be independently recalculated from its original record and run ID.
