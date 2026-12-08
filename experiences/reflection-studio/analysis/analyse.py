"""Verify a Reflection Studio export or a distributed developer example. Python 3.12+."""
import argparse
import json
import sys
from pathlib import Path
from frozen import read, require, verify_assets

QUOTE = "[privacy exercise quotation withheld]"
MEMO = "[privacy exercise memo withheld]"
WITHHELD = "withheld_by_privacy_policy"


def normalize(payload):
    require(isinstance(payload, dict), "Expected a JSON object")
    if "schema" in payload:
        require(payload["schema"] == "reflection-export/1", "Unsupported schema. Expected reflection-export/1 (research export).")
        for k in ("records","books","analysis","events","runs"):
            require(isinstance(payload.get(k),list), f"Research export requires array '{k}'")
        return "research-export/1", payload["records"]
    if payload.get("source") == "Recorded developer browser exercise":
        require(isinstance(payload.get("records"),list), "Developer exercise requires 'records'")
        return "developer-exercise/1", payload["records"]
    if payload.get("source") == "Recorded developer demonstration":
        require(isinstance(payload.get("record"),dict), "Read-only excerpt requires 'record'")
        return "developer-excerpt/1", [payload["record"]]
    raise ValueError("Unrecognised record type. Use a research export or one of the two bundled developer examples.")


def evidence(judgment, segment, unit):
    if judgment is None:
        return "not_applicable"
    span = judgment.get("span")
    if not isinstance(span,dict) or not span.get("quote"):
        return "missing_evidence"
    language = span.get("language")
    a,b = span.get("start"),span.get("end")
    if language not in ("en","zh-Hans") or type(a) is not int or type(b) is not int or not 0 <= a < b:
        return "invalid_quotation_or_span"
    # Length is sufficient for validating offsets. Never reconstruct a withheld quotation.
    text = unit["text"][language != "en"] if unit else None
    if text is not None and b > len(text):
        return "invalid_quotation_or_span"
    if segment.startswith("D04."):
        masked = span["quote"] == QUOTE and judgment.get("memo") == MEMO
        declared = judgment.get("evidenceStatus", WITHHELD)
        return WITHHELD if masked and declared == WITHHELD else "invalid_quotation_or_span"
    if span["quote"] == QUOTE or judgment.get("evidenceStatus") == WITHHELD:
        return "invalid_quotation_or_span"
    if text is None:
        return "missing_evidence"
    return "verified" if text[a:b] == span["quote"] else "invalid_quotation_or_span"


def overlap(left, right, space=None):
    if left is None or right is None:
        return None
    a,b = set(left),set(right)
    if space is not None:
        a &= space
        b &= space
    i,u = len(a & b),len(a | b)
    return {"intersection":i,"union":u,"jaccard":i/u if u else None,"exact":a==b}


def analyse(root, receipt_dir, payload):
    form, records = normalize(payload)
    units, book, runs, spaces, inventory = verify_assets(root, receipt_dir)
    units = dict(units)
    for unit in payload.get("segmentSources", []):
        sid = unit["id"]
        require(sid not in units and not sid.startswith("D04.") and isinstance(unit["text"],list) and len(unit["text"])==2 and all(isinstance(t,str) for t in unit["text"]), "Invalid edited segment source")
        units[sid] = unit
    books = {b["version"]:{c["id"] for c in b["codes"]} for b in payload.get("books",[book])}
    summaries = {s["id"]:s for s in payload.get("analysis",[])}
    if form == "research-export/1":
        require(payload.get("corpus")=="synthetic/1.0","Unsupported or missing working corpus version")
        require(len(summaries)==len(payload["analysis"]), "Duplicate stored summary")
        require(set(summaries)=={r["id"] for r in records if r.get("final")}, "Final judgments and stored analysis IDs differ")
        linked_runs = {r["run"] for r in records if r.get("run")}
        exported = {r["id"]:r for r in payload["runs"]}
        require(set(exported)==linked_runs and all(exported[k]==runs.get(k) for k in exported),"Exported model receipts differ from linked frozen runs")
    seen, rows, problems = set(), [], []
    for index, rec in enumerate(records):
        where = f"records[{index}]"
        require(isinstance(rec,dict), where+" must be an object")
        for k in ("id","segment","book","initial"):
            require(k in rec, f"{where}: missing '{k}'")
        rid,sid,version = rec["id"],rec["segment"],rec["book"]
        require(rid not in seen and isinstance(sid,str) and version in books, where+": duplicate ID or unknown codebook edition")
        seen.add(rid)
        require(isinstance(rec["initial"],dict), where+": initial reading is required")
        linked = rec.get("run")
        model = runs.get(linked)
        require(linked is None or model and model["segment"]==sid and model["book"]==version, where+": model run does not match segment and codebook")
        statuses = {}
        edits = rec.get("revisions",[])
        require(isinstance(edits,list), where+": revisions must be a list")
        for name, judgment in [("initial",rec["initial"]),("reviewed",rec.get("final"))]+[(f"revision-{i+1}",j) for i,j in enumerate(edits)]:
            if judgment is not None:
                require(isinstance(judgment,dict) and isinstance(judgment.get("codes"),list) and set(judgment["codes"])<=books[version],f"{where}.{name}: invalid or missing codes for edition {version}")
            statuses[name] = evidence(judgment,sid,units.get(sid))
        ok = all(s in {"verified",WITHHELD,"not_applicable"} for s in statuses.values())
        if not ok: problems.append(f"{where} ({sid}): "+", ".join(f"{k}={v}" for k,v in statuses.items() if v in {"missing_evidence","invalid_quotation_or_span"}))
        first,last = rec["initial"]["codes"],rec["final"]["codes"] if rec.get("final") else None
        candidate = ([model["code"]] if model["code"]!="NONE" else []) if model else None
        # The browser projects human-only pairs onto the same frozen six-label vocabulary.
        space = spaces[linked] if model else spaces["SM2-D01.01"]
        pairs = {}
        if ok:
            for key,l,r in [("initial-model",first,candidate),("initial-reviewed",first,last),("model-reviewed",candidate,last)]:
                pairs[key] = {"full":overlap(l,r),"shared":overlap(l,r,space) if space is not None else None}
            if form == "research-export/1" and last is not None:
                summary = summaries.get(rid)
                require(summary is not None and summary.get("initial")==first and summary.get("final")==last and summary.get("candidate")==candidate and summary["revision"]["jaccard"]==pairs["initial-reviewed"]["full"]["jaccard"],where+": stored analysis conflicts with the recorded judgments")
                stored_pairs = zip(summary["labelSpaces"], pairs, strict=True) if "labelSpaces" in summary else ()
                for stored, key in stored_pairs:
                    for view in ("full","shared"):
                        actual = pairs[key][view]
                        given = stored[view]
                        if actual is None:
                            require(given is None,where+": unexpected stored model comparison")
                        else:
                            require(isinstance(given,dict) and (given["numerator"],given["denominator"],given["jaccard"]) == (actual["intersection"],actual["union"],actual["jaccard"]),where+": stored overlap mismatch")
        rows.append({"record":rid,"segment":sid,"edition":version,"evidence":statuses,"comparisons":pairs,"excludedFromShared":sorted(books[version]-space) if space is not None else None})
    return {"schema":"reflection-verification/2","inputType":form,"inventory":inventory,"records":rows,"problems":problems}


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("assets",type=Path);p.add_argument("receipts",type=Path)
    p.add_argument("decisions",type=Path);p.add_argument("out",type=Path)
    a=p.parse_args()
    try:
        result=analyse(a.assets,a.receipts,read(a.decisions))
        a.out.write_text(json.dumps(result,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
        if result["problems"]:
            raise ValueError("; ".join(result["problems"]))
        print(f"Verified {result['inputType']}. {len(result['records'])} reading(s). Results: {a.out}")
    except (KeyError,ValueError,TypeError,IndexError,AttributeError,OSError) as error:
        reason=f"missing required field {error}" if isinstance(error,KeyError) else str(error)
        p.exit(2,f"Verification failed: {reason}\n")

if __name__=="__main__":
    main()

