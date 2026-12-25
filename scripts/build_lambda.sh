#!/usr/bin/env bash
# Empaqueta l'API per a AWS Lambda (Linux x86_64, Python 3.12) a build/lambda.zip.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf build/lambda && mkdir -p build/lambda
python -m pip install --quiet --target build/lambda \
  --platform manylinux2014_x86_64 --implementation cp --python-version 3.12 \
  --only-binary=:all: ".[aws]"
# boto3 ja és a l'entorn de Lambda: el traiem per reduir la mida del paquet.
rm -rf build/lambda/boto3 build/lambda/botocore build/lambda/s3transfer
# Arrencada de la Lambda que respon a trossos (vegeu src/acalpere/lambda_stream.py).
install -m 755 scripts/lambda_stream_bootstrap build/lambda/lambda_stream_bootstrap
# El codi va ja compilat: /var/task és només de lectura i, sense els .pyc, cada arrencada en fred ho
# recompila tot. Amb `unchecked-hash` valen encara que el zip canviï les dates dels fitxers.
python -c 'import sys; assert sys.version_info[:2] == (3, 12), "cal Python 3.12, com a la Lambda"'
find build/lambda -name __pycache__ -type d -prune -exec rm -rf {} +
python -m compileall -q -j 0 --invalidation-mode unchecked-hash build/lambda
(cd build/lambda && zip -qr ../lambda.zip .)
echo "build/lambda.zip: $(du -h build/lambda.zip | cut -f1)"
