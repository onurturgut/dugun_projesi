"""Reconcile private supplier price documents with the existing local inventory."""
import argparse
import csv
import hashlib
from decimal import Decimal
import json
from pathlib import Path
import re

import pymupdf

IMAGE_COLUMNS = {"eko-polen": (40301, 44), "polen-sade": (22500, 41)}
MONEY = r"(?:\d{1,3}(?:\.\d{3})+|\d+),\d{2}"
PDF_ROW = re.compile(
    rf"(?<!\d)(10|30)\s+(\d{{3}})\s+({MONEY})\s*₺\s+"
    r"(\d+,\d{2})\s*kg\.?\s*(özel|zarfsız|kuşaklı|1\.\s*hamur)",
    re.I,
)
LIST_DATE = "2026-06-05"


def cents(value):
    if re.fullmatch(MONEY, value) is None:
        raise ValueError(f"Invalid source amount: {value!r}")
    return int(Decimal(value.replace(".", "").replace(",", ".")) * 100)


def pdf_rows(source):
    with pymupdf.open(source) as document:
        text = "\n".join(page.get_text(sort=True) for page in document)
    if "5 Haziran 2026" not in text or "100 ADET" not in text:
        raise ValueError("Unexpected supplier date or quantity header")
    rows = [
        (a + b, amount, envelope, weight.replace(",", "."), None)
        for a, b, amount, weight, envelope in PDF_ROW.findall(text)
    ]
    declared_codes = {a + b for a, b in re.findall(r"\b(10|30) (\d{3})\b", text)}
    if {row[0] for row in rows} != declared_codes:
        raise ValueError("At least one PDF row is missing or ambiguous")
    print_card = re.search(r"Baskı Kartı\s+(" + MONEY + r")\s+(" + MONEY + ")", text)
    envelope = re.search(r"\bZarf\s+(" + MONEY + r")\s+(" + MONEY + r")\s+(" + MONEY + ")", text)
    die = re.search(r"Mühür Klişe Fiyatı\s+(" + MONEY + ")", text)
    seal = re.search(r"Mühür Adet Fiyatı\s+(" + MONEY + ")", text)
    extras = None
    if print_card and envelope and die and seal:
        extras = {
            "card_print_flat_cents": dict(zip(("offset", "foil"), map(cents, print_card.groups()))),
            "envelope_print_flat_cents": dict(zip(("offset", "foil", "emboss"), map(cents, envelope.groups()))),
            "seal_die_cents": cents(die[1]),
            "seal_per_unit_cents": cents(seal[1]),
            "currency": "TRY",
            "vat_included": None,
        }
    return rows, extras


def image_rows(collection, review, visual):
    start, rows_per_column = IMAGE_COLUMNS[collection]
    rows = []
    envelope_groups = {
        code: label for key, label in (
            ("without_envelope", "Zarfsız"), ("wrap", "Kuşaklı"), ("plain_paper", "1. Hamur")
        ) for code in visual[key]
    }
    for column in range(1, 4):
        recognized = (review / f"{collection}-clean-{column}.txt").read_text(encoding="utf-8").splitlines()
        amounts = [line.strip() for line in recognized if line.strip()]
        if len(amounts) != rows_per_column:
            raise ValueError(f"Unexpected OCR row count in {collection}, column {column}")
        for index, amount in enumerate(amounts):
            code = start + (column - 1) * rows_per_column + index
            rows.append((str(code), visual["corrections"].get(str(code), amount),
                         envelope_groups.get(code, "Özel"), None,
                         "Mühürsüz" if code in visual["without_seal"] else None))
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("inventory", type=Path, help="Existing inventory run under the ignored local workspace")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    inventory = args.inventory.resolve()
    if not inventory.is_relative_to(root / ".physical-invitation-work"):
        parser.error("The inventory and output must remain inside the ignored local workspace.")
    review = inventory / "pricing-review"
    visual = json.loads((review / "visual-corrections.json").read_text(encoding="utf-8-sig"))
    report, result = {}, []
    for path in sorted(inventory.glob("*/inventory.json")):
        collection = path.parent.name
        data = json.loads(path.read_text(encoding="utf-8"))
        source, = [row for row in data["files"] if row["classification"] == "Price Lists"]
        source_path = (root / source["path"]).resolve()
        if not source_path.is_relative_to(path.parent.resolve()):
            raise ValueError(f"Supplier source is outside its collection directory: {collection}")
        with source_path.open("rb") as source_file:
            if hashlib.file_digest(source_file, "sha256").hexdigest() != source["sha256"]:
                raise ValueError(f"Supplier document changed since inventory: {collection}")
        candidates = set(data["candidate_products"])
        is_image = collection in IMAGE_COLUMNS
        if is_image:
            extracted, extras = image_rows(collection, review, visual[collection]), None
        else:
            extracted, extras = pdf_rows(source_path)
            without_seal = set(visual.get(collection, {}).get("without_seal", []))
            extracted = [
                (code, amount, envelope, weight, "Mühürsüz" if int(code) in without_seal else variant)
                for code, amount, envelope, weight, variant in extracted
            ]
        codes = {row[0] for row in extracted}
        if len(codes) != len(extracted):
            raise ValueError(f"Duplicate supplier product codes in {collection}")
        report[collection] = {
            "source": source["path"],
            "source_sha256": source["sha256"],
            "method": "image_table_ocr_with_visual_corrections" if is_image else "embedded_pdf_text",
            "candidate_products": len(candidates),
            "list_rows": len(codes),
            "matched": len(candidates & codes),
            "products_without_list_row": sorted(candidates - codes),
            "list_rows_without_product": sorted(codes - candidates),
            "separate_print_and_seal_costs": extras,
        }
        for code, amount, envelope, weight, variant in extracted:
            total_cents = cents(amount)
            result.append({
                "collection": collection,
                "product_code": code,
                "inventory_match": code in candidates,
                "list_date": LIST_DATE,
                "valid_until": None,
                "quantity": 100,
                "currency": "TRY",
                "supplier_pack_cost_cents": total_cents,
                "supplier_unit_cost_try_exact": format(Decimal(total_cents) / Decimal(10_000), ".4f"),
                "vat_included": None,
                "envelope_descriptor": envelope,
                "weight_100_kg": weight,
                "variant_note": variant,
                "approval_status": "review_required",
                "sales_price_cents": None,
            })
    (review / "supplier-cost-review.json").write_text(
        json.dumps({"collections": report, "rows": result}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    with (review / "supplier-cost-review.csv").open("w", newline="", encoding="utf-8-sig") as output:
        writer = csv.DictWriter(output, fieldnames=list(result[0]), delimiter=";")
        writer.writeheader()
        writer.writerows(result)
    print(json.dumps({key: {field: value[field] for field in (
        "candidate_products", "list_rows", "matched", "products_without_list_row", "list_rows_without_product"
    )} for key, value in report.items()}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
