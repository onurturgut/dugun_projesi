"""Build a private design-source index from a completed invitation inventory."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re

DRAFT_CLASSES = {
    "Fonts": "font",
    "Monograms": "monogram_reference",
    "Typography Styles": "typography_reference",
    "Print Source Files": "print_source",
    "Product Information": "collection_information",
    "Product Images": "gallery_photo",
}
FONT_FORMATS = {".otf", ".ttf", ".ttc", ".woff", ".woff2"}
DESIGN_FORMATS = {".ai", ".eps", ".cdr", ".psd", ".pdf", ".svg"}
IMAGE_FORMATS = {".jpg", ".jpeg", ".png", ".webp", ".tiff", ".tif"}
LICENSE_NAME = re.compile(r"licen[cs]e|lisans|readme|copying|\beula\b|\bofl\b", re.I)
DECORATION_NAME = re.compile(r"çerçeve|desen|doku|dekoratif|ornament|pattern|texture|frame", re.I)
EXPLICIT_OPEN = re.compile(r"SIL Open Font License|scripts\.sil\.org/OFL|openfontlicense\.org|OFL-1\.1", re.I)
RESTRICTION = re.compile(r"personal[ _-]*(?:use[ _-]*)?only|free for personal use|non[ -]?commercial use only|demo version", re.I)
RESTRICTED_FILENAME = re.compile(r"(?:^|[ _-])(?:personal|noncommercial|trial|demo)(?:$|[ _-])", re.I)
LICENSE_TEXT = re.compile(r"copyright|lisans|license|telif|ticari kullanım|kullanım izni|usage rights", re.I)


def classify(row):
    name = row["name"]
    kind = DRAFT_CLASSES.get(row["classification"])
    if row["classification"] == "Product Images" and not row["product_code"]:
        return "unconfirmed_gallery_photo" if row["collection"] == "eko-polen" else "unconfirmed_design_image"
    if kind == "print_source" and re.match(r"harfler\.", name, re.I):
        return "lettering_asset"
    if kind == "font" and "monogram" in name.casefold():
        return "monogram_font"
    if kind:
        return kind
    if row["classification"] != "Other Assets" or name.startswith("._"):
        return None
    extension = row["type"]
    if LICENSE_NAME.search(name) and extension in {".txt", ".pdf", ".md", ".rtf", ".html", ""}:
        return "possible_license_document"
    if DECORATION_NAME.search(name) and extension in DESIGN_FORMATS | IMAGE_FORMATS:
        return "decoration_candidate"
    if extension in DESIGN_FORMATS:
        return "unconfirmed_design_document"
    if extension in IMAGE_FORMATS:
        return "print_reference_image"
    return None


def font_evidence(path):
    from fontTools.ttLib import TTCollection, TTFont

    def face_evidence(font):
        names = font["name"]
        description = names.getDebugName(13)
        license_url = names.getDebugName(14)
        text = " ".join(filter(None, (description, license_url, names.getDebugName(0), path.name)))
        if RESTRICTION.search(text) or RESTRICTED_FILENAME.search(path.stem):
            finding = "personal_or_noncommercial_signal"
        elif EXPLICIT_OPEN.search(text):
            finding = "embedded_ofl_claim"
        elif description or license_url:
            finding = "license_metadata_requires_review"
        else:
            finding = "no_license_metadata"
        return {
            "family": names.getBestFamilyName(),
            "style": names.getBestSubFamilyName(),
            "postscript_name": names.getDebugName(6),
            "license_description": description,
            "license_url": license_url,
            "embedding_flags": font["OS/2"].fsType if "OS/2" in font else None,
            "license_signal": finding,
        }

    with path.open("rb") as stream:
        signature = stream.read(4)
    if not signature:
        raise ValueError("Font file is empty")
    opener = TTCollection if signature == b"ttcf" else TTFont
    with opener(path, lazy=True) as source:
        return [
            face_evidence(font) for font in (source.fonts if isinstance(source, TTCollection) else [source])
        ]


def inspect_pdf(document, *, sample_vectors):
    if document.needs_pass:
        return {"format": "pdf", "password_required": True}
    count = min(len(document), 2)
    pages = [document[index] for index in range(count)]
    return {
        "page_count": len(document),
        "pages_sampled": count,
        "selectable_text": any(page.get_text().strip() for page in pages),
        "embedded_raster_images": any(page.get_images() for page in pages),
        "optional_content_groups": len(document.get_ocgs()),
        "vector_paths_observed": any(page.get_drawings() for page in pages) if sample_vectors else None,
    }


def design_evidence(path, sample_vectors):
    import pymupdf

    with path.open("rb") as source:
        magic = source.read(1024)
    extension = path.suffix.lower()
    if b"%PDF-" in magic:
        with pymupdf.open(path, filetype="pdf") as document:
            details = inspect_pdf(document, sample_vectors=sample_vectors)
            if sample_vectors and not document.needs_pass:
                hits = []
                for page in document:
                    for line in page.get_text().splitlines():
                        if LICENSE_TEXT.search(line):
                            hits.append(line.strip()[:500])
                details["rights_text_candidates"] = hits[:20]
        return {"container": "pdf_compatible", **details}
    if extension == ".cdr":
        if magic.startswith(b"RIFF"):
            return {"container": "riff", "riff_type": magic[8:12].decode("ascii", "replace"),
                    "editability": "requires_coreldraw_review"}
        if magic.startswith(b"PK\x03\x04"):
            return {"container": "zip_variant", "editability": "requires_coreldraw_review"}
    if magic.startswith(b"%!PS"):
        return {"container": "postscript", "editability": "requires_design_editor_review"}
    if magic.startswith(b"8BPS"):
        return {"container": "photoshop", "editability": "layer_structure_unverified"}
    return {"container": extension.lstrip("."), "editability": "unverified"}


def build(project, inventory):
    library = {}
    manual = []
    collection_ids = {}
    vector_samples = set()
    for manifest in sorted(inventory.glob("*/inventory.json")):
        collection = manifest.parent.name
        document = json.loads(manifest.read_text(encoding="utf-8"))
        codes = set(document["candidate_products"])
        by_product = {}
        shared = []
        unresolved = []
        for row in document["files"]:
            kind = classify(row)
            if not kind:
                continue
            path = (project / row["path"]).resolve()
            if not path.is_relative_to(manifest.parent.resolve()) or not path.is_file():
                raise ValueError(f"Asset leaves collection or is missing: {row['path']}")
            digest = row["sha256"]
            code = row["product_code"] if row["product_code"] in codes else None
            parent_codes = [
                re.sub(r"\s+", "", parent.name)
                for parent in path.relative_to(manifest.parent).parents
                if re.fullmatch(r"[0-9]{2}\s*[0-9]{3}", parent.name)
            ]
            foreign_folder_code = next((candidate for candidate in parent_codes if candidate not in codes), None)
            if not code and not foreign_folder_code and kind in {"font", "monogram_font", "print_reference_image"}:
                code = next((candidate for candidate in parent_codes if candidate in codes), None)
            placement = {"collection": collection, "kind": kind, "product_code": code,
                         "path": row["path"], "code_candidates": row["code_candidates"],
                         "unmatched_folder_code": foreign_folder_code}
            record = library.get(digest)
            if record is None:
                record = {"sha256": digest, "bytes": row["bytes"], "format": row["type"],
                          "publish_allowed": False, "rights_status": "requires_review", "placements": []}
                library[digest] = record
                try:
                    if row["type"] in FONT_FORMATS:
                        record["font_faces"] = font_evidence(path)
                    elif row["type"] in DESIGN_FORMATS:
                        sample_key = (collection, kind, row["type"])
                        sample = sample_key not in vector_samples
                        vector_samples.add(sample_key)
                        record["structure"] = design_evidence(path, sample)
                except (OSError, ValueError, KeyError, RuntimeError) as error:
                    record["inspection_error"] = str(error)
                except Exception as error:
                    # Supplier formats vary; a failed parser must not discard the asset or aliases.
                    record["inspection_error"] = f"{type(error).__name__}: {error}"
            record["placements"].append(placement)
            if code:
                by_product.setdefault(code, set()).add(digest)
            elif foreign_folder_code or kind.startswith("unconfirmed") or kind in {"print_source", "print_reference_image", "decoration_candidate"}:
                manual.append({"sha256": digest, **placement})
                unresolved.append(digest)
            else:
                shared.append(digest)
        collection_ids[collection] = {
            "shared_assets": sorted(set(shared)),
            "product_assets": {code: sorted(hashes) for code, hashes in sorted(by_product.items())},
            "unresolved_assets": sorted(set(unresolved)),
        }
    if not library:
        raise ValueError("No design assets found in the supplied inventory")
    return library, collection_ids, manual


def write(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("inventory", type=Path)
    args = parser.parse_args()
    project = Path(__file__).resolve().parents[1]
    inventory = args.inventory.resolve()
    if not inventory.is_relative_to(project / ".physical-invitation-work"):
        parser.error("Inventory and reports must remain under the ignored local workspace.")
    out = inventory / "design-library"
    out.mkdir(exist_ok=True)
    assets, collections, manual = build(project, inventory)
    summary = {
        "unique_files": len(assets),
        "source_placements": sum(len(record["placements"]) for record in assets.values()),
        "asset_kinds": dict(Counter(p["kind"] for record in assets.values() for p in record["placements"])),
        "unique_formats": dict(Counter(record["format"] for record in assets.values())),
        "font_face_license_signals": dict(Counter(f["license_signal"] for record in assets.values()
                                                for f in record.get("font_faces", []))),
        "collection_product_links": {name: len(value["product_assets"]) for name, value in collections.items()},
        "manual_asset_placements": len(manual),
        "inspection_errors": sum("inspection_error" in record for record in assets.values()),
        "publication_approved": 0,
    }
    write(out / "library.json", {"summary": summary, "collections": collections, "assets": assets})
    write(out / "manual-review.json", manual)
    write(out / "summary.json", summary)
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
