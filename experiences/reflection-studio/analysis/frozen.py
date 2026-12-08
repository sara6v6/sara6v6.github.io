"""Read and verify the distributed bilingual corpus and offline inference receipts."""
import csv
import hashlib
import json


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as error:
        raise ValueError(f"{path.name}: invalid JSON at line {error.lineno}, column {error.colno}") from error


def digest(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def verify_assets(root, receipts):
    corpus = read(root / "corpus.json")
    book = read(root / "codebook.json")
    provenance = read(root / "MODEL_PROVENANCE.json")
    require(corpus["version"] == provenance["corpusVersion"] and book["version"] == provenance["codebookVersion"], "Corpus or codebook version mismatch")
    units, expected_csv = {}, []
    for doc in corpus["documents"]:
        starts = [0, 0]
        for segment in doc["segments"]:
            sid = segment["id"]
            require(sid not in units and sid.startswith(doc["id"]+"."), f"{sid}: ambiguous document membership")
            units[sid] = segment
            for j, lang in enumerate(corpus["languages"]):
                text = segment["text"][j]
                end = starts[j] + len(text)
                require(segment["bounds"][j] == [starts[j], end], f"{sid}: document bounds changed")
                expected_csv.append((doc["id"], sid, lang, doc["context"][j], text, str(starts[j]), str(end), doc["split"], corpus["version"]))
                starts[j] = end + 1
    with (root / "corpus.csv").open(encoding="utf-8", newline="") as stream:
        fields = ("document","segment","parallel_language","context","text","start_cp","end_cp","split","version")
        actual = [tuple(row[k] for k in fields) for row in csv.DictReader(stream)]
    require(actual == expected_csv, "Corpus JSON and CSV representations differ")
    runs, concepts = read(root / "runs.json"), read(root / "concepts.json")
    spaces, index, invalid = {}, {}, []
    codes = {c["id"] for c in book["codes"]}
    for item in runs + concepts:
        sid, rid = item["segment"], item["id"]
        constrained = "status" in item
        receipt = read(receipts / ((sid if constrained else rid) + ".json"))
        require(receipt["run"] == item, f"{rid}: receipt metadata differs from index")
        for field in ("request", "response"):
            require(digest(receipt[field+"UTF8"]) == item[field+"Sha256"], f"{rid}: {field} hash mismatch")
        req = json.loads(receipt["requestUTF8"])
        raw = json.loads(json.loads(receipt["responseUTF8"])["choices"][0]["message"]["content"])
        text = units[sid]["text"][0]
        require(req["messages"][-1]["content"].endswith(text) and item["language"] == "en" and not sid.startswith("D04."), f"{rid}: input provenance mismatch")
        require(item["model"] == "SmolLM2-135M-Instruct Q4_K_M" and all(req[k] == v for k,v in provenance["sampling"].items()), f"{rid}: model or sampling mismatch")
        spec = provenance["promptVersions"][item["promptVersion"]]
        require(req["max_tokens"] == spec["max_tokens"], f"{rid}: token budget differs")
        if constrained:
            props = req["response_format"]["json_schema"]["schema"]["properties"]
            valid = all(raw[k] == item[k] and raw[k] in props[k]["enum"] for k in ("code","quote","rationale","alternative"))
            a,b = item["span"]
            require(valid and 0 <= a < b <= len(text) and text[a:b] == item["quote"] and item["status"] == "valid", f"{rid}: recorded choice or source mismatch")
            require(item["book"] == book["version"] and item["weightsSha256"] == provenance["weightsSha256"], f"{rid}: frozen model or edition mismatch")
            spaces[rid] = set(props["code"]["enum"]) - {"NONE"}
            require(spaces[rid] <= codes and rid not in index, f"{rid}: invalid candidate space or duplicate run")
            index[rid] = item
        else:
            require(raw == item["output"] and (raw["quote"] in text) == item["valid"], f"{rid}: open proposal differs")
            if not item["valid"]:
                invalid.append(rid)
    require(len(units) == 36 and len(corpus["documents"]) == 6 and len(index) == 30 and len(concepts) == 3 and len(invalid) == 2, "Frozen inventory count mismatch")
    require({r["segment"] for r in index.values()} == {sid for sid in units if not sid.startswith("D04.")}, "Constrained coverage mismatch")
    return units, book, index, spaces, {"documents":6, "units":len(units), "parallelRows":len(actual), "constrainedRuns":len(index), "openProposals":len(concepts), "invalidExactQuotes":invalid}

