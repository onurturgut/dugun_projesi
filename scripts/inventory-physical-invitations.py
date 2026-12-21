"""Extract supplier archives and write local, review-only inventories."""
import argparse
import hashlib
import json
import os
from pathlib import Path, PureWindowsPath
import re
import shutil
import subprocess
from tempfile import mkdtemp
import unicodedata

COLLECTIONS = {
    "eko-polen": "ekopolen.zip",
    "polen-sade": "polen sade.zip",
    "stylish": "stylish.zip",
    "sunnet": "sünnet davetiyeleri.zip",
}
ARCHIVES = (".zip", ".rar", ".7z", ".tar", ".tgz", ".tar.gz", ".tar.bz2", ".tar.xz")
IMAGES = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff", ".bmp", ".avif"}
FONTS = {".ttf", ".otf", ".woff", ".woff2", ".ttc"}
PRINT = {".ai", ".eps", ".cdr", ".psd", ".indd"}
CODE = re.compile(r"(?<!\d)(\d{4,6})(?!\d)")


def folded(value):
    value = unicodedata.normalize("NFKD", value.casefold().replace("ı", "i"))
    return "".join(char for char in value if not unicodedata.combining(char))


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def classify(path):
    context = folded(path.as_posix())
    extension = path.suffix.lower()
    if "__MACOSX" in path.parts or path.name.startswith("._") or path.name.lower() in ("thumbs.db", ".ds_store"):
        return "Other Assets"
    if context.endswith(ARCHIVES):
        return "Archive"
    if extension in FONTS:
        return "Fonts"
    if "fiyat" in context or "price list" in context:
        return "Price Lists"
    if "yazi stil" in context or "yazi-stil" in context or "yazi sitil" in context:
        return "Typography Styles"
    if "monogram" in context:
        return "Monograms"
    if "genel bilgi" in context:
        return "Product Information"
    if extension in PRINT or (extension == ".pdf" and "calisma dosya" in context):
        return "Print Source Files"
    if extension in IMAGES and "calisma dosya" not in context:
        return "Product Images"
    return "Other Assets"


def tar(*args):
    return subprocess.run(["tar", *map(str, args)], capture_output=True, check=True)


def unpack(source, target):
    names = tar("-tf", source).stdout.decode("mbcs" if os.name == "nt" else "utf-8").splitlines()
    listing = tar("-tvf", source).stdout.splitlines()
    if len(names) != len(listing) or any(row[:1] not in (b"-", b"d") for row in listing):
        raise ValueError("Unsupported archive entries (links, special files or multiline names)")
    seen = set()
    for name in names:
        path = PureWindowsPath(name)
        key = str(path).casefold()
        if (not path.parts or path.anchor or ".." in path.parts or key in seen
                or any(part.endswith((".", " ")) or any(c in part for c in ':*?"<>|')
                       or os.path.isreserved(part) for part in path.parts)):
            raise ValueError(f"Unsafe or colliding archive entry: {name}")
        seen.add(key)
    target.mkdir()
    tar("-xkf", source, "-C", target)


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def inventory(root, work, collection, filename):
    rows, issues = [], []
    seen_files, seen_archives = {}, set()
    collection_root = work / collection
    collection_root.mkdir()

    def visit(archive, target, archive_hash):
        if archive_hash in seen_archives:
            return
        try:
            unpack(archive, target)
        except (ValueError, OSError, subprocess.CalledProcessError) as error:
            detail = getattr(error, "stderr", None)
            issues.append({"path": archive.relative_to(root).as_posix(),
                           "error": detail.decode("utf-8", "replace").strip() if detail else str(error)})
            return
        seen_archives.add(archive_hash)
        for file in sorted(target.rglob("*")):
            if not file.is_file():
                continue
            relative = file.relative_to(collection_root)
            byte_hash = digest(file)
            category = classify(relative)
            row = {
                "name": file.name,
                "path": file.relative_to(root).as_posix(),
                "type": file.suffix.lower(),
                "bytes": file.stat().st_size,
                "collection": collection,
                "product_code": None,
                "related_product": None,
                "sha256": byte_hash,
                "classification": category,
                "duplicate_of": seen_files.get(byte_hash),
            }
            rows.append(row)
            seen_files.setdefault(byte_hash, row["path"])
            if category == "Archive":
                visit(file, file.with_name(file.name + ".contents"), byte_hash)

    source = root / "invitation-references" / filename
    source_hash = digest(source)
    visit(source, collection_root / "source", source_hash)
    return index(collection_root, {
        "source": source.relative_to(root).as_posix(),
        "source_sha256": source_hash,
        "summary": {"source_bytes": source.stat().st_size},
        "files": rows,
        "archive_errors": issues,
    })


def code_candidates(collection, path, category):
    if collection == "eko-polen" and category == "Product Images":
        folder = path.parent.name
        # Eko photo filenames contain photo IDs. The enclosing folder gives the product code.
        return [folder] if folder.isascii() and folder.isdecimal() else []
    stem = re.sub(r"(?<![0-9])([0-9]{2}) +([0-9]{3})(?![0-9])", r"\1\2", path.stem)
    return sorted(set(CODE.findall(stem)))


def index(collection_root, document):
    collection = collection_root.name
    rows = document["files"]
    manual = []
    products = {}
    for row in rows:
        path = Path(row["path"]).parts[3:]
        relative = Path(*path)
        category = classify(relative)
        row["classification"] = category
        if category not in ("Product Images", "Print Source Files"):
            row["code_candidates"] = []
            continue
        codes = code_candidates(collection, relative, category)
        row["code_candidates"] = codes
        if (category == "Product Images" and "foto" in folded(relative.as_posix()) and len(codes) == 1
                and (collection != "eko-polen" or re.fullmatch(r"40[0-9]{3}", codes[0]))):
            products.setdefault(codes[0], {}).setdefault(row["sha256"], row["path"])
    for row in rows:
        row["product_code"] = None
        row["related_product"] = None
        if row["classification"] not in ("Product Images", "Print Source Files"):
            continue
        codes = row["code_candidates"]
        if len(codes) == 1 and codes[0] in products:
            row["product_code"] = codes[0]
            row["related_product"] = f"{collection}/{codes[0]}"
        else:
            manual.append(row["path"])
    counts = {label: sum(row["classification"] == label for row in rows) for label in
              ("Product Images", "Price Lists", "Print Source Files", "Fonts",
               "Typography Styles", "Monograms", "Product Information", "Other Assets", "Archive")}
    summary = {
        "collection": collection,
        "source_bytes": document["summary"]["source_bytes"],
        "extracted_bytes": sum(row["bytes"] for row in rows),
        "counts": counts,
        "candidate_products": len(products),
        "multi_image_products": sum(len(images) > 1 for images in products.values()),
        "duplicate_files": sum(row["duplicate_of"] is not None for row in rows),
        "unmatched_files": len(manual),
        "archive_failures": len(document["archive_errors"]),
    }
    document.update(summary=summary, manual_review=manual,
                    candidate_products={code: list(images.values()) for code, images in products.items()})
    write_json(collection_root / "inventory.json", document)
    print(json.dumps(summary, ensure_ascii=False), flush=True)
    return summary


def main():
    root = Path(__file__).resolve().parents[1]
    directory = root / ".physical-invitation-work"
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reindex", help="Reclassify a completed inventory run without extracting again")
    args = parser.parse_args()
    if args.reindex:
        work = directory / args.reindex
        if work.resolve().parent != directory.resolve() or not (work / "summary.json").is_file():
            parser.error("reindex requires the name of a completed local inventory run")
        write_json(work / "summary.json", [
            index(work / collection, json.loads((work / collection / "inventory.json").read_text(encoding="utf-8")))
            for collection in COLLECTIONS
        ])
        return
    directory.mkdir(exist_ok=True)
    total = sum((root / "invitation-references" / name).stat().st_size
                for name in COLLECTIONS.values())
    if shutil.disk_usage(directory).free < 4 * total:
        raise SystemExit("Insufficient free space for extraction")
    work = Path(mkdtemp(prefix="inventory-", dir=directory))
    print(work.relative_to(root), flush=True)
    write_json(work / "summary.json", [
        inventory(root, work, collection, filename)
        for collection, filename in COLLECTIONS.items()
    ])


if __name__ == "__main__":
    main()
