# Hypothesis Evaluation

| Hipotesis operasional | Evaluasi berdasarkan data |
|---|---|
| Batch penuh mengurangi gas per record | Didukung secara deskriptif pada lima pasangan Group A. |
| Batching selalu lebih hemat gas | Tidak didukung; singleton pada 0,2 record/detik memakai gas lebih tinggi. |
| Batching mengurangi latency pada overload serial | Didukung bersyarat pada satu record/detik dan jendela 30 record per run. |
| Target 30 selalu lebih baik daripada 10 | Tidak didukung untuk seluruh workload; ukuran aktual Group B serupa. |
| Gas lebih rendah berarti storage atau biaya uang lebih rendah | Tidak diukur dan tidak diklaim. |
| Integritas kriptografis membuktikan ketepatan pengiriman fisik | Tidak didukung oleh desain eksperimen digital ini. |

Label di atas adalah evaluasi operasional hasil eksperimen, bukan pernyataan bahwa rumusan hipotesis akademik telah disetujui dosen. Uji sensitivitas tidak menghasilkan signifikansi pada 5%.
