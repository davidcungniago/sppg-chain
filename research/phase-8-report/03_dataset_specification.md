# Dataset Specification

Generator aktual berada pada fungsi logicalDataset/fixture di [phase8-pilot.cjs](../sppg-chain/tools/phase8-pilot.cjs). Seed tetap `SPPG-P8-20261127-v1`,namespace `pilot1`,schema evidence2 tanpa perubahan. Setiap fixture menyimpan dataset.json,config,canonical records,public signatures dan SHA256 atas serialisasi rows. Private key,session token dan password tidak diekspor.

140 dossiers per run:indices0–19 warm-up,20–139 measured. Quantity10+(index mod7),integer unit price1,budget1.000.000 dan procurement capacity100.000. Seluruh institusi,vendor,sekolah,dokumen dan accounting bersifat sintetis. File content berasal dari seed,group,arrival rate,repetition,index dan quantity sehingga karakteristik logis setara di pasangan strategi. Evidence/distribution IDs menambahkan namespace konfigurasi agar tidak berbenturan;logicalId hanya label pembandingan,tidak dipakai untuk menghindari on-chain uniqueness.

Fixture membuat registration requests dan tiga institutional approvals,procurement authorization,distribution serta school signature. Semua transaksi prasyarat harus sukses sebelum pengukuran;record pertama diverifikasi validateEvidenceV2 dan schoolReceiptHash dibanding state aktual. Receipt reference adalah **EIP712 typed digest lengkap**,bukan struct hash. Timestamp/signature/contract address bergantung state chain sehingga reproduksibilitas berarti logical dataset deterministik dan fixture state terdokumentasi,bukan signature byte-identik setelah deployment baru.

Setiap run mempunyai jurnal hash transaksi,manifest deployment,baseline resource,record hash,expiry,nonce dan policy version. Approval expiry diambil dari request aktual saat resume;receipt payload terdahulu dibaca dari transaksi agar tidak diganti diam-diam. Dataset correctness9 record dipisahkan dari eksperimen. Dataset awal yang gagal tidak dihapus atau dicampur ke hasil terukur.

## Workload Generalization Limit

Pilot menggunakan quantity kecil10?16 dan dokumen teks sintetis ringkas dari template. Ini workload homogen untuk memvalidasi fixture,integritas dan instrumentasi,bukan representasi distribusi ukuran dokumen atau volume operasional MBG. Main protocol perlu menentukan distribusi quantity/ukuran file/jenis evidence berdasarkan skenario simulasi yang disepakati,tanpa memakai data pribadi. Upload cost pada GroupB tidak boleh digeneralisasi ke foto/PDF besar dari dataset teks ini.

Setiap fixture memiliki satuSPPG,satuvendor,satusekolah dan satu procurement yang dirujuk140distribution. Application signer dan school signer dipakai ulang,sementara resource IDs/deployment berbeda per fixture. Ini workload dengan locality tinggi,tidak mewakili campuran banyakSPPG/sekolah/vendor. Validasi tetap sama pada kedua metode;generalisasi gas/cache memerlukan workload-diversity factor pada main protocol.
