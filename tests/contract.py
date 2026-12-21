"""Check HTTP verbs and paths without depending on generated controller names."""
import json
from pathlib import Path
import re
import sys
root = Path(__file__).resolve().parents[1]
spec = (root/'docs/API_CONTRACTS.md').read_text().split('## 14. Endpoint index')[1]
expected = set(re.findall(r'\| (GET|PUT|PATCH|DELETE|POST) (/api/[^ |]+)',spec))
source = Path(sys.argv[1]) if len(sys.argv)>1 else root/'docs/swagger.json'
paths = json.loads(source.read_text())['paths']
actual = {(verb.upper(),path) for path, methods in paths.items() if path.startswith('/api/') for verb in methods}
assert len(expected)==50,expected
assert expected==actual, (expected-actual,actual-expected)
print('All 50 API operations match the contract.')
