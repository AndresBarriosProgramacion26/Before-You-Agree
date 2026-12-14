import unittest
from pathlib import Path
import tempfile
from scripts.locales import validate


class CatalogTest(unittest.TestCase):
    def test_invalid_catalogs(self):
        with tempfile.TemporaryDirectory() as temp:
            path=Path(temp)/'messages.json'
            for raw in ['{"a":{"message":"missing"}}','{"a":{"message":"$2"}}',
                        '{"a":{"message":"$1"},"a":{"message":"$1"}}',
                        '{"b":{"message":"$1"}}','{"a":{"message":"<b>$1</b>"}}']:
                path.write_text(raw)
                with self.assertRaises(ValueError):
                    validate(path,{'a':{'message':'$1'}})
