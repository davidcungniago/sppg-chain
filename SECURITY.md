# Security

Dependency produksi diperiksa ulang dan tidak memiliki advisory npm pada pemeriksaan ini. Development:13low+8moderate, tanpa high/critical; daftar per-advisory pada evidence/publication/vulnerability_review.json. Dependency toolchain tidak dinaikkan demi angka audit nol. Gunakan fixture sintetis lokal, jangan publikasikan server dev/RPC, jangan menandatangani rahasia produksi.

Semua private key, JWT dan password di .runtime dikecualikan dari distribusi. Pattern scan tidak menjamin semua rahasia terdeteksi; review manusia screenshot/log/hak cipta tetap wajib. Observer gateway baca-saja dan role auditor tidak memberi hak investigator. Laporkan masalah secara privat kepada pengelola; kanal publik belum ditetapkan.

## MetaMask demonstration transport boundary

The demo-only wallet bridge issues network configuration only to authenticated writing roles. Its loopback RPC capability is a local credential, generated under excluded runtime secrets; it is not a validator/JWT signing key. Never publish it or screen-share wallet network settings. RPC URLs are redacted in backend request logs, and the transport has bounded requests, batches and an explicit method/parameter allowlist. Origin restrictions supplement capability authentication; they do not replace it.

Business submission additionally requires a durable five-minute payload-bound wallet intent created by the owning authenticated application session, an active matching on-chain account, and a valid raw transaction signature. The claim checks intent status, expiry and session again atomically; cancellation cannot claim an already received signature. The existing transaction service persists signed bytes before broadcast. Institution typed-data approvals remain independent. This is a single-host laboratory boundary, not a production wallet custody or internet-facing RPC architecture.

MetaMask confirmation returns a hash; the application verifies backend receipt status before success. Unknown outcomes retain an intent for reconciliation. Session storage contains only pending user/intent/hash identifiers, never signing keys or RPC capability. Actual extension/device rehearsal and human privacy review remain required; see the [wallet guide](PANDUAN_PENGGUNA_LENGKAP.md#menghubungkan-metamask).

## QR portability and current advisory review

The demo frontend pins jsqr 1.4.0 (Apache-2.0) as a lazy local QR decoder. Camera pixels stay on the device; processing is bounded and scanning cannot consume a token or submit a transaction. Decoding proves only that a QR payload was read. Backend school scope, nonce, expiry and signature checks remain authoritative. Native-camera lifecycle tests are supplemented with real pixel decoding from controlled canvas streams; physical presenter-camera verification is still pending.

Current npm audit reports two affected dependency nodes (ethers/ws) for GHSA-37g9-w4hg-h9qr; the same finding exists in the pre-change lockfile. Node ws 8.21.0 is not present in the inspected browser bundle, and the demo backend uses HTTP JSON-RPC. This documents current non-exposure of that WebSocket-specific path, not a claim of zero vulnerabilities. Before introducing Node WebSocket connections, isolate and test an appropriate patch; do not force-upgrade frozen historical dependencies. Upstream advisory: https://github.com/advisories/GHSA-37g9-w4hg-h9qr. See the raw baseline/current audits and bundle trace under excluded runtime evidence, and retain all human publication review gates.
