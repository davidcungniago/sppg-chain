const {ethers,network}=require('hardhat');
const H=ethers.id,Z=ethers.ZeroHash;
const abi=ethers.AbiCoder.defaultAbiCoder(),hash=(types,values)=>ethers.keccak256(abi.encode(types,values));
const S=H('SPPG-01'),V=H('VENDOR-01'),D=H('SCHOOL-01'),S2=H('SPPG-02'),D2=H('SCHOOL-02');
const approvalTypes={Approval:[{name:'requestId',type:'bytes32'},{name:'institution',type:'uint8'},{name:'payload',type:'bytes32'},{name:'nonce',type:'uint256'},{name:'expiry',type:'uint64'},{name:'accountEpoch',type:'uint64'}]};
const receiptTypes={Receipt:[['distributionId','bytes32'],['schoolId','bytes32'],['quantity','uint256'],['evidenceDigest','bytes32'],['revision','uint64'],['accepted','bool'],['signer','address'],['accountEpoch','uint64'],['nonce','uint256'],['expiry','uint64']].map(([name,type])=>({name,type}))};
const evidenceTypes={EvidenceRecord:[['schemaVersion','uint32'],['evidenceId','bytes32'],['procurementId','bytes32'],['distributionId','bytes32'],['schoolId','bytes32'],['documentDigest','bytes32'],['dossierDigest','bytes32'],['distributionRevision','uint64'],['policyVersion','uint64'],['signer','address'],['accountEpoch','uint64'],['nonce','uint256'],['expiry','uint64']].map(([name,type])=>({name,type}))};
async function domain(contract,name,override={}){return{name,version:'1',chainId:(await ethers.provider.getNetwork()).chainId,verifyingContract:await contract.getAddress(),...override};}
async function expiry(){return (await ethers.provider.getBlock('latest')).timestamp+3600;}
async function fixture({harness=true,prepared=false}={}){
 const a=await ethers.getSigners();
 const initial=[{who:a[0].address,institution:0,scope:S,roles:2|4|64},...a.slice(1,5).map((x,i)=>({who:x.address,institution:i+1,scope:Z,roles:1})),{who:a[5].address,institution:0,scope:V,roles:8},{who:a[6].address,institution:0,scope:D,roles:16},{who:a[7].address,institution:0,scope:S2,roles:4},{who:a[8].address,institution:0,scope:D2,roles:16},{who:a[10].address,institution:0,scope:Z,roles:128},{who:a[11].address,institution:1,scope:Z,roles:1},{who:a[12].address,institution:1,scope:Z,roles:2|64}];
 const registry=await (await ethers.getContractFactory('InstitutionRegistry')).deploy(initial);await registry.waitForDeployment();
 const workflow=await (await ethers.getContractFactory('ApprovalWorkflow')).deploy(registry);await workflow.waitForDeployment();await(await registry.bindWorkflow(workflow)).wait();
 const core=await(await ethers.getContractFactory(harness?'CoreHarness':'SPPGCore')).deploy(registry,workflow);await core.waitForDeployment();
 const anchor=await(await ethers.getContractFactory(harness?'TestAnchoring':'UnavailableAnchoring')).deploy();await anchor.waitForDeployment();
 const payment=await(await ethers.getContractFactory('PaymentAuthorization')).deploy(core,anchor);await payment.waitForDeployment();
 const e={a,registry,workflow,core,anchor,payment,harness};
 if(prepared)await prepare(e);return e;
}
async function request(e,target,action,subject,payload,{proposer=e.a[0],expires,nonce}={}){
 const end=expires??await expiry(),n=nonce??await e.workflow.requestNonces(proposer.address);
 const c=e.workflow.connect(proposer);const id=await c.createRequest.staticCall(target,H(action),subject,payload,n,end);
 await(await c.createRequest(target,H(action),subject,payload,n,end)).wait();return{id,payload,expiry:end};
}
async function vote(e,r,institution,{signer=e.a[institution],overrides={},domainOverride={},nonce}={}){
 const acc=await e.registry.account(signer.address),n=nonce??await e.workflow.approvalNonces(signer.address);
 const value={requestId:r.id,institution,payload:r.payload,nonce:n,expiry:r.expiry,accountEpoch:acc[4],...overrides};
 const signature=await signer.signTypedData(await domain(e.workflow,'SPPG Approval',domainOverride),approvalTypes,value);
 return{value,signature,send:()=>e.workflow.approve(r.id,institution,value.nonce,value.expiry,value.accountEpoch,signature)};
}
async function approve(e,r,list=[1,2,3]){for(const i of list)await(await(await vote(e,r,i)).send()).wait();return r;}
async function approvedRequest(e,target,action,subject,payload,options){const r=await request(e,target,action,subject,payload,options);return approve(e,r);}
async function activate(e,id,kind){const r=await approvedRequest(e,e.registry,'REGISTER',id,hash(['bytes32','uint8'],[id,kind]));await(await e.registry.activateEntity(id,kind,r.id)).wait();}
async function prepare(e){for(const [id,kind]of [[S,1],[V,2],[D,3],[S2,1],[D2,3]])await activate(e,id,kind);await allocate(e,S,1000000n);const r=await approvedRequest(e,e.core,'GOVERN',H('PAYMENT_BINDING'),hash(['address'],[await e.payment.getAddress()]));await(await e.core.bindPayment(e.payment,r.id)).wait();}
async function allocate(e,id,amount){const r=await approvedRequest(e,e.core,'BUDGET',id,hash(['bytes32','uint256'],[id,amount]));await(await e.core.allocateBudget(id,amount,r.id)).wait();return r;}
async function procurement(e,{id=H('P-1'),sppg=S,vendor=V,quantity=100n,price=10n,digest=H('proc-document')}={}){
 const payload=hash(['bytes32','bytes32','bytes32','uint256','uint256','bytes32','uint64'],[id,sppg,vendor,quantity,price,digest,1]);const r=await approvedRequest(e,e.core,'PROCUREMENT',id,payload);await(await e.core.createProcurement(id,sppg,vendor,quantity,price,digest,r.id)).wait();return{id,sppg,vendor,quantity,price,digest,request:r};
}
async function distribution(e,{id=H('D-1'),procurementId=H('P-1'),school=D,quantity=20n,digest=H('delivery-document')}={}){await(await e.core.createDistribution(id,procurementId,school,quantity,digest)).wait();return{id,procurementId,school,quantity,digest};}
async function signReceipt(e,d,{signer=e.a[6],overrides={},domainOverride={}}={}){const acc=await e.registry.account(signer.address);const state=await e.core.distributions(d.id);const value={distributionId:d.id,schoolId:d.school,quantity:d.quantity,evidenceDigest:d.digest,revision:state.revision,accepted:true,signer:signer.address,accountEpoch:acc[4],nonce:await e.core.receiptNonces(signer.address),expiry:await expiry(),...overrides};const signature=await signer.signTypedData(await domain(e.core,'SPPG Evidence',domainOverride),receiptTypes,value);return{value,signature};}
async function confirm(e,d,options){const r=await signReceipt(e,d,options);await(await e.core.submitReceipt(r.value,r.signature)).wait();return r;}
async function signEvidence(e,d,{signer=e.a[0],overrides={},domainOverride={}}={}){const acc=await e.registry.account(signer.address),state=await e.core.distributions(d.id);const value={schemaVersion:1,evidenceId:H('E-'+d.id+'-'+state.revision),procurementId:d.procurementId,distributionId:d.id,schoolId:d.school,documentDigest:d.digest,dossierDigest:H('dossier'),distributionRevision:state.revision,policyVersion:await e.workflow.policyVersion(),signer:signer.address,accountEpoch:acc[4],nonce:await e.core.evidenceNonces(signer.address),expiry:await expiry(),...overrides};const signature=await signer.signTypedData(await domain(e.core,'SPPG Evidence',domainOverride),evidenceTypes,value);return{value,signature};}
async function anchored(e,d){const x=await signEvidence(e,d),leaf=await e.core.validateEvidence(x.value,x.signature);await(await e.core.consumeForTest(x.value,x.signature)).wait();await(await e.anchor.markForTest(e.core,x.value.evidenceId,leaf)).wait();return{...x,leaf};}
async function authorize(e,d,x){const r=await approvedRequest(e,e.payment,'PAYMENT',d.id,hash(['bytes32','bytes32','bytes32'],[d.id,x.value.evidenceId,x.leaf]));await(await e.payment.authorize(d.id,x.value.evidenceId,r.id)).wait();return r;}
async function reconfigure(e,who,institution,scope,roles,active){const payload=hash(['address','uint8','bytes32','uint256','bool'],[who,institution,scope,roles,active]);const subject=ethers.zeroPadValue(who,32);const r=await approvedRequest(e,e.registry,'GOVERN',subject,payload);await(await e.registry.configureAccount(who,institution,scope,roles,active,r.id)).wait();return r;}
module.exports={ethers,network,H,Z,hash,S,V,D,S2,D2,domain,expiry,approvalTypes,receiptTypes,evidenceTypes,fixture,request,vote,approve,approvedRequest,activate,prepare,allocate,procurement,distribution,signReceipt,confirm,signEvidence,anchored,authorize,reconfigure};
