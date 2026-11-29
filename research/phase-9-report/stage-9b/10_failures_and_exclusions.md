# Failures and Exclusions

Semua attempt gagal/interupsi dipertahankan. Preflight awal mengalami sampel CIM tidak lengkap; perbaikan tidak memperbarui timestamp sampel valid lama dan tetap menerapkan batas freshness. Interupsi implementasi GroupA disimpan terpisah. Kegagalan main dan invalidasi matchedgroup ada pada `main/paired-group-validity.json` serta `main/analysis/invalid_attempts.csv`. Run lambat yang valid tidak dikeluarkan.


Sumber: `main/analysis/final-experiment-summary.json`, CSV mentah dan direktori `main/runs`. Warm-up dikecualikan dari outcome primer. Pilot, calibration, reliability dan preflight tidak digabung.
