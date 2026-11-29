"""Publication-style descriptive diagnostics from actual Stage9A CSV only."""
from pathlib import Path
import csv,datetime
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
R=Path(__file__).resolve().parents[3]/'phase-9-report'/'stage-9a';D=R/'charts';D.mkdir(exist_ok=True)
plt.rcParams.update({'font.size':10,'axes.spines.top':False,'axes.spines.right':False,'figure.dpi':150})
with (R/'validation_runs.csv').open() as f:rows=list(csv.DictReader(f))
cal=[r for r in rows if r['purpose']=='calibration'];fig,axs=plt.subplots(1,2,figsize=(10,4),layout='constrained')
for i,(b,c) in enumerate([(1,'#174B3B'),(10,'#446F91'),(30,'#B27937')]):
 xs=sorted([r for r in cal if int(r['target_batch_size'])==b],key=lambda r:float(r['arrival_rate_rps']));label='Individual' if b==1 else f'Batch target {b}';positions=[j+(i-1)*.24 for j in range(len(xs))];axs[0].bar(positions,[float(r['p95_end_to_end_ms'])/1000 for r in xs],width=.22,label=label,color=c);axs[1].bar(positions,[float(r['mean_actual_batch_size']) for r in xs],width=.22,label=label,color=c)
for ax in axs:ax.set_xticks([0,1],['0.1','0.2']);ax.set_xlabel('Arrival rate (record/s)')
axs[0].set(ylabel='P95 end-to-end (s)',title='Satu run/rate/strategi; 12 record/run');axs[1].set(ylabel='Rata-rata ukuran batch aktual',title='Timeout 2 s; semua batch aktual = 1');axs[0].legend(fontsize=8);axs[1].set_ylim(0,1.4);fig.suptitle('Stage 9A — HTTP loopback; bukan hasil eksperimen utama');fig.savefig(D/'calibration.png');fig.savefig(D/'calibration.svg');plt.close(fig)
with (R/'resource_measurements.csv').open() as f:resources=list(csv.DictReader(f))
def dt(s):return datetime.datetime.fromisoformat(s.replace('Z','+00:00'))
def with_gaps(xs,ys,max_gap):
 xout=[];yout=[]
 for i,(x,y) in enumerate(zip(xs,ys)):
  if i and x-xs[i-1]>max_gap:xout.append(float('nan'));yout.append(float('nan'))
  xout.append(x);yout.append(y)
 return xout,yout
t0=dt(resources[0]['timestamp_utc']);x=[(dt(r['timestamp_utc'])-t0).total_seconds()/60 for r in resources];fig,axs=plt.subplots(2,1,figsize=(10,6),sharex=True,layout='constrained');axs[0].plot(*with_gaps(x,[float(r['windows_committed_bytes'])/2**30 for r in resources],1),color='#174B3B',label='Windows committed');axs[0].plot(*with_gaps(x,[float(r['windows_commit_limit_bytes'])/2**30 for r in resources],1),color='#B33B3B',linestyle='--',label='Commit limit');axs[0].set(ylabel='GiB',title='Sampel host; gap > 60 s dibiarkan kosong');axs[0].legend()
with (R/'native_memory_measurements.csv').open() as f:native=list(csv.DictReader(f))
for name in sorted({r['container'] for r in native}):
 ns=[r for r in native if r['container']==name and r.get('cgroup_current_bytes')];tx=[(dt(r['timestamp_utc'])-t0).total_seconds()/60 for r in ns];axs[1].plot(*with_gaps(tx,[float(r['cgroup_current_bytes'])/2**20 for r in ns],2),label=name.replace('sppg-chain-validator-','').replace('-1',''),linewidth=1)
axs[1].axhline(512,linestyle='--',color='#B33B3B',label='Container cap');axs[1].set(ylabel='Cgroup memory.current (MiB)',xlabel='Menit sejak sampel pertama');axs[1].legend(ncol=3,fontsize=8);fig.suptitle('Stage 9A — diagnostik resource, beberapa host-session');fig.savefig(D/'resources.png');fig.savefig(D/'resources.svg');plt.close(fig)
print('Actual diagnostic charts exported;not main comparative results')
