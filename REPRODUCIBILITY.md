# REPRODUCIBILITY

Jalankan npm ci di root dan masing-masing versions/{demo,historical}/frontend. Jalankan npm run build:demo, npm run test:demo dan npm run test:historical. Analisis offline: buat virtualenv, pip install -r requirements-analysis.txt, lalu python scripts/repository.py analysis. Data dan protokol berada di research/.
