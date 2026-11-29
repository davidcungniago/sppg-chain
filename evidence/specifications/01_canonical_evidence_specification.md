# Canonical Evidence Specification

Schema **2**, type **EvidenceRecordV2**, dibekukan dalam [spec JSON](../sppg-chain/spec/evidence-v2.json). Schema1 Phase3 dipertahankan untuk regression tests; tidak ada writer schema1 pada engine produksi baru. Semua data sintetis. Tidak ada dokumen, foto, identitas siswa, atau informasi pribadi on-chain.

| Field order | Solidity type |
|---|---|
| 1. schemaVersion | uint32 |
| 2. evidenceId | bytes32 |
| 3. procurementId | bytes32 |
| 4. distributionId | bytes32 |
| 5. sppgId | bytes32 |
| 6. schoolId | bytes32 |
| 7. confirmedQuantity | uint256 |
| 8. documentDigest | bytes32 |
| 9. dossierDigest | bytes32 |
| 10. schoolReceiptHash | bytes32 |
| 11. sppgApprovalId | bytes32 |
| 12. vendorApprovalId | bytes32 |
| 13. schoolApprovalId | bytes32 |
| 14. procurementApprovalId | bytes32 |
| 15. distributionRevision | uint64 |
| 16. procurementVersion | uint64 |
| 17. policyVersion | uint64 |
| 18. observedAt | uint64 |
| 19. signedAt | uint64 |
| 20. signer | address |
| 21. accountEpoch | uint64 |
| 22. nonce | uint256 |
| 23. expiry | uint64 |
| 24. evidenceType | uint8 |

Semua field statis: ABI berurutan24 kata32byte =768byte sebelum typeHash; uint unsigned big-endian left-zero-padding, address20byte dipad menjadi32, bytes32 tepat32byte. JSON hanya transport: field tepat, integer decimal string, nilai negatif/overflow/unsafe JS number ditolak. Tidak ada konkatenasi string dinamis atau packed encoding dinamis.

Document digest adalah SHA-256 **bytes asli**, tanpa normalisasi. Dossier digest juga mengikat bytes yang diberikan signer; verifier dokumen utama tidak otomatis memverifikasi seluruh berkas dossier. Canonical evidence serialization adalah ABI, bukan urutan properti JSON. Signature digest EIP712 memakai Keccak-256, domain name SPPG Evidence/version1/runtime chainId/alamat core; typeHash dan schemaVersion2 memisahkan record baru. Leaf memakai Keccak dengan domain leaf tersendiri, bukan SHA-256 dokumen.

Timestamp UTC Unix seconds:0 < observedAt ≤ receipt block time ≤ signedAt ≤ anchoring block time ≤ expiry ≤ signedAt+30hari. observedAt merupakan pernyataan signer, bukan jam fisik terpercaya. Quantity harus persis quantity receipt/distribusi; SPPG, sekolah, procurement version/revision, receiptHash dan empat approval references harus cocok dengan state yang dipersist workflow. Historical consumed approval berlaku pada registrasi/procurement saat eksekusi; payment masih memerlukan approval tersendiri menurut kebijakan yang berlaku.

Bukti: [Solidity](../sppg-chain/contracts/EvidenceAnchoring.sol), [TypeScript](../sppg-chain/src/evidence.ts), [Python](../sppg-chain/verifier/verify.py), [30 golden records](fixtures/golden-vectors.json). ABI mengacu [spesifikasi Solidity0.8.28](https://docs.soliditylang.org/en/v0.8.28/abi-spec.html); domain signature mengacu [EIP712](https://eips.ethereum.org/EIPS/eip-712), dengan nonce/expiry eksplisit karena EIP712 sendiri bukan proteksi replay lengkap.
