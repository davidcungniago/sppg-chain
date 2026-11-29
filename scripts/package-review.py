from pathlib import Path
import json,hashlib,zipfile,shutil,datetime,re
root=Path(__file__).resolve().parents[1];workspace=root.parents[1];report=workspace/'phase-12b-report'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def write(n,title,text):(report/n).write_text('# '+title+'\n\n'+text+'\n',encoding='utf-8')
runtime=root/'.runtime/acceptance/test-results'
for p in runtime.iterdir():
 if p.is_file() and p.suffix in {'.json','.jsonl','.txt','.png'}:shutil.copy2(p,report/'test-results'/('acceptance-'+p.name))
review=json.loads((root/'third-party/license_review.json').read_text());shutil.copy2(root/'third-party/license_review.json',report/'license_review.json');shutil.copy2(root/'dependency_license_inventory.csv',report/'dependency_license_inventory.csv')
protected=json.loads((workspace/'phase-12a-report/af3-source/protected-baseline.json').read_text());bad=[n for n,h in protected.items() if sha(workspace/n)!=h];assert not bad
(report/'test-results/baseline-preservation.json').write_text(json.dumps({'checked':len(protected),'mismatches':bad,'phase12a1ArchiveSHA256':sha(workspace/'phase12a1_review_bundle.zip'),'historicalBenchmarkRepeated':False},indent=2))
for name,title,text in [
('01_repository_readiness.md','Repository Readiness','Teknis COMPLETE: staging terpisah; clean dependency install, kontrak127/143, smoke18, analisis54665, dua workflow aktual dan observer tervalidasi. Gate publikasi tetap terpisah. Frozen source dan dua versi dipertahankan. Tidak ada Git init/push atau benchmark baru.'),
('02_clean_install_validation.md','Clean Install Validation','Instalasi npm root dan dua frontend, Python virtualenv, build dua versi dan regresi sudah lulus pada gate sebelumnya. Runtime baru menggunakan port21545–21549, PostgreSQL26435, API3215, frontend5283. Database schema app dan volume baru. Readiness aktual200. Log gagal awal dan koreksi disimpan, tidak dihapus.'),
('03_security_and_secret_scan.md','Security and Secret Scan','Scan pola terakhir tersedia di test-results/secret-scan-completion.json. Secret runtime dikecualikan; private key dan password tidak dibundel. Review manusia screenshot/log/lisensi tetap diperlukan. Data sintetis bukan identitas pemerintah. Tidak ada tracked file Git karena Git belum diinisialisasi. Sanitasi hanya publication copy; manifest numerik/kriptografi dan reproduksi analisis dipertahankan.'),
('04_license_and_attribution.md','License and Attribution',f"Semua30notice awal ditinjau, termasuk26yang sebelumnya pending. {sum(x['finalStatus']=='REVIEWED_NOTICE_PRESERVED' for x in review['reviews'])}notice upstream dipertahankan. Sisanya diklasifikasikan reference-only dengan release metadata, repo dan batas retrieval yang eksplisit. node_modules/nativebinary tidak didistribusikan. Hal ini bukan konflik lisensi yang ditemukan; sebelum mendistribusikan dependency terpasang/binary, notice yang belum didapat memerlukan review manusia. LGPL web3-utils development dicatat terpisah. Lisensi proyek belum dipilih. Inventaris460package dan THIRD_PARTY_NOTICES.md menyertakan kewajiban."),
('05_member_work_packages.md','Member Work Packages','Tabel lengkap course, nama, ID yang terkonfirmasi/pending, file dan acceptance tersedia di CONTRIBUTORS.md. Semua adalah pekerjaan usulan; anggota harus review, tes dan commit sendiri. Import awal harus disebut existing project import. Tidak ada statistik atau commit kontribusi buatan.'),
('06_research_reproducibility.md','Research Reproducibility','45run/15pairedgroups/15750measured/750warm-up/6310tx/16500proofrecorded. Reproduksi offline54665checks lulus pada virtualenv baru. Publication sanitization mengubah metadata path/host dengan manifest, tidak gas/hash/evidenceID. Protokol7b572a309cfc71e3c060e481a1158a33df201717ce4ac99fd55d9baca56468b9tetap. Pilot tidak digabung main.'),
('07_publication_checklist.md','Publication Checklist','Usulan repo sppg-chain. Deskripsi: Synthetic permissioned blockchain audit platform and reproducible evidence-anchoring research. Owner harus menyetujui release setelah human privacy/security, licenseownership dan contribution review. Perintah Git/branch/PR di CONTRIBUTING.md. Tidak ada remote atau public repository dibuat.'),
('08_clean_install_business_workflow.md','Clean Install Business Workflow','Acceptance API aktual menggunakan sesi dan wallet sintetis perinstitusi: register SPPG/vendor/sekolah, threeapprovals, budget, proposal, procurement, distribution, QR school, evidence, individual dan batch, payment, audit. Bindingpayment dilakukan sebagai deploymentconfiguration dengan tigaapproval, bukan API bypass. 54transaksi workflow awal, ditambah2fixture investigator; receipt/journal tersedia. Publicaggregate dan snapshot45run diperiksa. Browserloginresearch/auditor dan protectedroute diperiksa terpisah; workflow lengkap dilakukan melalui API, bukan diklaim semuanya melalui browser. Batchsize1 adalah smoke, bukan benchmark.'),
('09_observer_validation.md','Observer Validation','Limaendpoint memeriksa canonicalblockhash, receipt, bytecode dan settledstate. Observer excluded from4validators, quorum tetap3. Gateway menolak send/admin/voting dan mixedbatch; read tanpaJWT ditolak. Directauditorcontractdispute ditolak; investigator128 dapat dispute dan tidak dapat settle. Bukti five-node-consistency dan targeted-security tersedia. Satu host bukan lima institusi fisik independen.'),
('10_dependency_vulnerability_review.md','Dependency Vulnerability Review','Fresh npm audit completion:13low8moderate,0high0critical. Produksi0; frontend0pada gate sebelumnya. Per-advisory URL/title, exactinstalledversion,direct/transitive,mitigation dan residualrisk tersedia vulnerability_review.json. Mayoritas exposuretoolchain Hardhat/coverage/Mocha dan librarycrypto/transforms. Jangan memasukkan input tidak dipercaya atau keyproduksi. Tidak ada auditfixforce atau lockfileupgrade. Metadata audit adalah snapshot, bukan jaminan status mendatang.'),
('11_documentation_validation.md','Documentation Validation','README diperluas: arsitektur, dua versi, screenshot, hasil ilmiah, prasyarat, seluruh perintah cleaninstall, auth/wallet, tests, analysis, safetyshutdown dan troubleshooting. DEMO_GUIDE menjelaskan acceptance; THIRD_PARTY_NOTICES melengkapi atribusi. Perintah criticalnetwork/db/deploy/seed/backend/frontend berhasil dijalankan. Semua package entrypoint diaudit. Lisensiproyek belum dipaksakan.'),
('12_remaining_human_approval_gates.md','Remaining Human Approval Gates','A teknis COMPLETE. B reviewmanual keamanan/privacy pending. C hakcipta/lisensiproyek dan redistributionnotice yang tidak dapat diambil pendingowner/humanreview. D kontribusianggota autentik pending. E otorisasiownerpublicrelease belum ada. F adaptasiPBFT→QBFT/EIP712 akademik pending. Tidak ada Phase12C, manuscript submission atau publication.')]:write(name,title,text)
status={'phase':'12B','technicalStatus':'COMPLETE','status':'COMPLETE','publicationAuthorized':False,'manualReviewPending':True,'licenseOwnershipApprovalPending':True,'authenticContributionsPending':True,'academicAdaptationsPending':True,'mainBenchmarkRepeated':False,'historicalBaselineVerifiedFiles':len(protected),'updatedUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'nextAction':'Owner and human review gates; no publication or Phase12C without authorization'}
(report/'phase12b_status.json').write_text(json.dumps(status,indent=2));(report/'execution_checkpoint.json').write_text(json.dumps(status,indent=2))
files={}
for p in root.rglob('*'):
 if not p.is_file():continue
 parts=p.relative_to(root).parts
 if any(x in {'.runtime','node_modules','__pycache__'} for x in parts) or(parts[0]=='versions' and any(x in {'artifacts','cache','build','dist'} for x in parts)):continue
 files[p.relative_to(root).as_posix()]=sha(p)
(report/'repository_manifest.json').write_text(json.dumps(files,indent=2))
# Logs retain failure semantics but remove local profile paths and machine hostnames.
for p in (report/'test-results').iterdir():
 if p.suffix not in {'.json','.jsonl','.txt','.log'}:continue
 b=p.read_bytes()
 try:s=b.decode('utf-16') if b.startswith(b'\xff\xfe') else b.decode('utf-8-sig')
 except UnicodeError:continue
 s=re.sub(r'[A-Za-z]:[\\/]+Users[\\/]+[^\\/\r\n"\s]+', '<LOCAL_PROFILE>',s);s=s.replace('DavidCN','LAB_HOST');p.write_text(s,encoding='utf-8')
bundle=workspace/'phase12b_review_bundle.zip'
if bundle.exists():shutil.copy2(bundle,workspace/'phase12b_review_bundle-before-completion.zip')
with zipfile.ZipFile(bundle,'w',zipfile.ZIP_DEFLATED) as z:
 for p in report.rglob('*'):
  if p.is_file() and p.suffix!='.pid':z.write(p,'phase-12b-report/'+p.relative_to(report).as_posix())
 for n in files:z.write(root/n,'repository/'+n)
with zipfile.ZipFile(bundle) as z:assert z.testzip() is None
(workspace/'phase12b_review_bundle.sha256').write_text(sha(bundle)+'  phase12b_review_bundle.zip\n');print(json.dumps({'status':'COMPLETE','files':len(files),'sha256':sha(bundle)}))
