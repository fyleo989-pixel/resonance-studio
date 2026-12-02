"""Build the distributable Edge connector from the repository source."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parent
with ZipFile(root / "docs" / "connector.zip", "w", ZIP_DEFLATED) as archive:
    for source in sorted((root / "extension").glob("*")):
        if source.is_file():
            archive.write(source, "extension/" + source.name)
print("Built docs/connector.zip")

