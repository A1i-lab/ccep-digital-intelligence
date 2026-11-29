"""Conservative pre-publication scan; no network, no secret values printed."""
from pathlib import Path
import re,sys
ROOT=Path(__file__).resolve().parents[1]
EXCLUDED={'.git','node_modules','dist','.venv','__pycache__','playwright-report','test-results'}
PATTERNS={
 'credential':r'(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{30,}|sk-[A-Za-z0-9_-]{25,}|-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----)',
 'private-local-path':r'/Users/[^/\s]+/',
 'private-contact':r'aliabdelhamid949|(?:\+33[ .-]?6[ .-]?41[ .-]?92)',
 'credential-file':r'(?!)',
}
problems=[];count=0
for p in ROOT.rglob('*'):
 if not p.is_file() or any(x in EXCLUDED for x in p.relative_to(ROOT).parts):continue
 if p.name.startswith('.env') and p.name!='.env.example':problems.append((str(p.relative_to(ROOT)),'environment-file'));continue
 if p.suffix.lower() in {'.pdf','.docx','.pem','.key','.p12','.pfx'}:problems.append((str(p.relative_to(ROOT)),'unexpected-sensitive-file'));continue
 if p.name=='scan_public.py':continue
 try:s=p.read_text()
 except UnicodeError:continue
 count+=1
 for label,pattern in PATTERNS.items():
  if re.search(pattern,s):problems.append((str(p.relative_to(ROOT)),label))
if problems:
 for path,label in problems:print(f'FAIL {label}: {path}')
 sys.exit(1)
print(f'PASS: {count} text files scanned; no matching credentials, private contacts, local user paths, or unexpected sensitive documents. Manual review still required.')
