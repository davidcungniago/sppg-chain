# Merkle Tree Specification

Domain tags adalah Keccak-256 atas literal UTF8: SPPG_CHAIN_EVIDENCE_LEAF_V2, SPPG_CHAIN_MERKLE_NODE_V2, SPPG_CHAIN_BATCH_ROOT_V2 dan SPPG_CHAIN_BATCH_ID_V2. Rumus lengkap bertipe terdapat di [spec](../sppg-chain/spec/evidence-v2.json).

- Struct hash = keccak256(abi.encode(typeHash, record)).
- Leaf = keccak256(abi.encode(LEAF_DOMAIN,chainId,core,structHash)).
- Parent = keccak256(abi.encode(NODE_DOMAIN,left,right)). Urutan tidak disortir.
- Batch root = keccak256(abi.encode(ROOT_DOMAIN,chainId,core,batchId,uint256(count),treeRoot)).
- BatchId mengikat domain,chainId,core,submitter,nonce batch dan uint32 schema2. Kontrak hanya menerima nextBatchId(caller).

Urutan leaf sama dengan urutan record pada calldata. Pada setiap level ganjil node terakhir diduplikasi; single-leaf treeRoot adalah leaf, tetapi root batch tetap context-wrapped. Proof berurutan dari bawah ke atas; index zero-based menentukan kiri/kanan. Jumlah sibling persis ceil(log2(count)); padding ganjil harus sama dengan current node. Empty,lebih30,signature-count mismatch ditolak. Duplicate ID/distribusi ditolak store global; pembangkit proof juga menolak leaf duplikat.

Tidak ada endpoint submit root arbitrer. Root dibangun on-chain dari setiap record yang tervalidasi. Batch tidak mengurangi validasi total menjadi O(log n): validasi signature/business dan write per record O(n), konstruksi tree O(n), proof per record O(log n). Root batch mengikat ID/count/network/contract; leaf tetap sama untuk individual dan batch1.

Bukti: [engine](../sppg-chain/contracts/EvidenceAnchoring.sol), [vectors ukuran1/2/3/5/10/30](fixtures/golden-vectors.json), [unit tests](../sppg-chain/test/anchoring.test.cjs), [proof fixtures dan verifier trust](evidence/besu-2026-11-26T13-23-51-513Z/proof-1.json). Ordered tree ini tidak menggunakan default sorted-pair proof OpenZeppelin.
