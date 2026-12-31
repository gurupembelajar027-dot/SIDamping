const $=s=>document.querySelector(s),side=$('#side');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let T=null,D=null,menu='Beranda',hal=1,cari='',status='',urut=['kelompok',1],charts=[],antre=Promise.resolve();
const YA=['','Ya'],VAL=['','Menunggu Validasi','Tervalidasi'];
/* [kolom, label, opsi]; tanpa opsi = teks */
const MENU={
 Peserta:['Peserta PPG',[['kelompok','Kelompok'],['nik','NIK'],['nama_peserta','Nama'],['jk','JK',['L','P']],['asal_sekolah','Asal Sekolah'],['asal_kabupaten','Asal Kabupaten'],['bidang_studi','Bidang Studi'],['lptk_ppg','LPTK PPG'],['angkatan','Angkatan'],['jenjang','Jenjang',['','PAUD','TK','SD','SMP','SMA','SMK','SLB']],['provinsi','Provinsi']]],
 HasilUKPPPG:['Hasil UKPPPG',[['link_bukti_lulus','Link Bukti Kelulusan']]],
 Pendaftaran:['Pendaftaran PPG',[['status_ajuan','Status Ajuan',['Belum Disetujui','Disetujui','Ditolak']],['link_konfirmasi_lptk','Link Konfirmasi LPTK'],['link_bukti_disetujui','Link Bukti']]],
 LaporDiri:['Lapor Diri',[['status_lapor','Status',['Belum','Sudah']],['link_bukti','Link Bukti']]],
 Modul:['Ruang GTK',[1,2,3].flatMap(i=>[['jurnal_m'+i,'Jurnal M'+i,YA],['validasi_m'+i,'Validasi M'+i,VAL]])],
 UKPPPG:['Daftar UKPPPG',[['daftar','Daftar',YA],['nim_terbit','NIM Terbit',YA],['link_bukti','Link Bukti']]],
 UKin:['Dokumen UKin',[['up_perangkat','Perangkat',YA],['link_perangkat','Link Perangkat'],['up_video_utuh','Video Utuh',YA],['link_video_utuh','Link Video Utuh'],['up_video_edit','Video Edit',YA],['link_video_edit','Link Video Edit'],['link_bukti_ss','Link Bukti SS']]],
 UTBK:['UTBK',[['daftar','Daftar',YA],['lokasi','Lokasi'],['tanggal','Tanggal'],['sesi','Sesi'],['waktu','Waktu',['','Pagi','Siang']],['pukul','Pukul'],['lptk_pengawas','LPTK Pengawas'],['kode_pengawas','Kode Pengawas']]]
};
const TAHAP=[['Lapor Diri',r=>r.LaporDiri.status_lapor==='Sudah'],['Modul 1-3',r=>[1,2,3].every(i=>r.Modul['jurnal_m'+i]==='Ya'&&r.Modul['validasi_m'+i]==='Tervalidasi')],['Daftar UKPPPG',r=>r.UKPPPG.daftar==='Ya'],['Bukti UKin',r=>!!r.UKin.link_bukti_ss],['Daftar UTBK',r=>r.UTBK.daftar==='Ya']];

async function call(aksi,...args){
 let j;
 try{j=await(await fetch(CONFIG.GAS_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({aksi,args})})).json();}
 catch(e){throw new Error('Server tidak terjangkau. Cek koneksi dan GAS_URL.');}
 if(!j.ok)throw new Error(j.pesan);return j.data;
}
function toast(m){const t=$('#toast');t.textContent=m;clearTimeout(t.t);t.t=setTimeout(()=>t.textContent='',4000);}
async function masuk(e){
 e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;b.textContent='Memeriksa...';
 try{const r=await call('login',$('#u').value.trim(),$('#p').value);if(!r.ok)throw{message:r.pesan};
  T=r.token;if(r.wajib)return formSandi();await muat(r.data);}
 catch(x){toast(x.message);}finally{b.disabled=false;b.textContent='Masuk';}
}
function formSandi(){
 dlg.innerHTML='<h3>Ganti password awal</h3><label>Password baru (min. 8)<input id="pb" type="password" minlength="8"></label><button class="btn" id="ok">Simpan</button>';
 dlg.showModal();$('#ok').onclick=async()=>{try{await call('gantiSandi',T,$('#pb').value);dlg.close();await muat();}catch(x){toast(x.message);}};
}
async function muat(siap){
 D=siap||await call('muat',T);simpanSesi(T);
 try{sessionStorage.setItem('sd_data',JSON.stringify(D));}catch(e){}
 tampil();
}
function tampil(){
 D.kelompok.sort((a,b)=>a.kelompok.localeCompare(b.kelompok,'id',{numeric:true}));$('#login').hidden=true;$('#app').hidden=false;
 $('#siapa').innerHTML=`<div><b>${esc(D.user.nama)}</b><small>${esc(D.user.peran)}</small></div>${D.user.foto?`<img class="av" src="${esc(D.user.foto)}" alt="">`:`<span class="av">${esc(D.user.nama.slice(0,2).toUpperCase())}</span>`}`;
 const f=$('#fk').value;$('#fk').innerHTML='<option value="">Semua Kelompok</option>'+D.kelompok.map(k=>`<option>${esc(k.kelompok)}</option>`).join('');$('#fk').value=f;
 const g=$('#fang').value,ang=[...new Set(D.rows.map(r=>r.Peserta.angkatan).filter(Boolean))].sort();
 $('#fang').innerHTML='<option value="">Semua Angkatan</option>'+ang.map(a=>`<option>${esc(a)}</option>`).join('');$('#fang').value=ang.includes(g)?g:'';
 $('#kaki').textContent='Data diperbarui '+new Date(D.waktu).toLocaleString('id-ID')+' | Sumber: SIDamping';
 render();
}
function simpanSesi(t){try{t?sessionStorage.setItem('sd_token',t):(sessionStorage.removeItem('sd_token'),sessionStorage.removeItem('sd_data'));}catch(e){}}
function keluar(){if(T)call('logout',T).catch(()=>{});simpanSesi('');location.hash='';T=D=null;AKUN=[];$('#app').hidden=true;$('#login').hidden=false;$('#p').value='';$('#isi').innerHTML='';}
function pindah(m){menu=m;hal=1;cari=status='';urut=['kelompok',1];side.classList.remove('buka');render();}
const aktif=()=>D.rows.filter(r=>!r.Peserta.deleted_at&&(!$('#fk').value||r.Peserta.kelompok===$('#fk').value)&&(!$('#fang').value||r.Peserta.angkatan===$('#fang').value));
const IKON={Beranda:'house',Peserta:'users',Pendaftaran:'user-check',LaporDiri:'clipboard-check',Modul:'graduation-cap',UKPPPG:'list-checks',UKin:'file-text',UTBK:'monitor-check',HasilUKPPPG:'award',Pengguna:'user-cog',Kelompok:'contact'};
const ikon=n=>`<i data-lucide="${n}"></i>`;
function ic(){window.lucide&&lucide.createIcons();}
function render(){
 $('#nav').innerHTML=['Beranda',...Object.keys(MENU),...(D.user.peran==='Admin'?['Kelompok','Pengguna']:[])].map(m=>`<button title="${MENU[m]?MENU[m][0]:m}" class="${m===menu?'on':''}" onclick="pindah('${m}')">${ikon(IKON[m])}${MENU[m]?MENU[m][0]:m}</button>`).join('');
 charts.forEach(c=>c.destroy());charts=[];
 menu==='Beranda'?beranda():menu==='Pengguna'?pengguna():menu==='Kelompok'?halKelompok():halaman();ic();
}
const persen=(n,t)=>t?(n*100/t).toLocaleString('id-ID',{maximumFractionDigits:1})+'%':'0%';
const kartu=(l,n,ket,i,ik)=>`<div class="c${i%5}"><span>${ikon(ik)}</span><section><small>${l}</small><b>${n}</b><small>${ket}</small></section></div>`;
function beranda(){
 const rows=aktif(),n=rows.length,kel=D.kelompok.filter(k=>!$('#fk').value||k.kelompok===$('#fk').value);
 const unik=k=>new Set(kel.map(x=>x[k]).filter(Boolean)).size;
 const W=['#3B5BDB','#22B455','#8B3FE8','#FB9A0B','#1795A8','#DC2626','#DB2777','#64748B'];
 const K=[['Kelompok',kel.length,'Aktif pendampingan','users'],['Peserta',n,'Total terdaftar','graduation-cap'],['Pendamping',new Set(kel.flatMap(x=>[x.nama_pendamping,x.nama_pendamping2]).filter(Boolean)).size,'Pendamping kelompok','user-check'],['Panitia',unik('nama_panitia'),'Tim pengelola','contact'],
  ...TAHAP.map(([l,f],i)=>{const j=rows.filter(f).length;return[l,j,`${persen(j,n)} dari ${n}`,['clipboard-check','book-open','list-checks','file-up','monitor-check'][i]];})];
 const rk=kel.map(k=>{const r=rows.filter(x=>x.Peserta.kelompok===k.kelompok),j=TAHAP.map(t=>r.filter(t[1]).length);
  return{k:k.kelompok,n:r.length,j,skor:r.length?j.reduce((a,b)=>a+b)*20/r.length:0};});
 const st=['Disetujui','Belum Disetujui','Ditolak'],js=st.map(s=>rows.filter(r=>(r.Pendaftaran.status_ajuan||st[1])===s).length);
 $('#isi').innerHTML=`<div class="stat">${K.map((c,i)=>kartu(c[0],c[1],c[2],i,c[3])).join('')}</div>
 <div class="grafik"><div class="card"><h3>Status Ajuan (${n})</h3><div class="donat"><canvas id="g1"></canvas></div></div>
 <div class="card"><h3>Progres per Tahap (%)</h3><div class="donat"><canvas id="g2"></canvas></div></div>
 <div class="card peringkat"><h3>${ikon('trophy')} Kelompok Teratas</h3>${[...rk].sort((a,b)=>b.skor-a.skor).slice(0,5).map((x,i)=>`<div><span class="nomor">${i+1}</span>${esc(x.k)}<b>${x.skor.toFixed(1)}%</b></div>`).join('')}</div></div>
 <div class="bawah"><section><div class="card tabel" style="max-height:440px;overflow:auto"><table><tr><th>Kelompok</th><th>Peserta</th><th>Lapor Diri</th><th>Modul 1-3</th><th>UKPPPG</th><th>Tren</th></tr>${rk.map(x=>`<tr><td>${esc(x.k)}</td><td>${x.n}</td>${[0,1,2].map(i=>`<td>${x.j[i]} (${persen(x.j[i],x.n)})</td>`).join('')}<td>${garis(D.tren[x.k])}</td></tr>`).join('')}</table></div></section>
 <section><div class="card"><h3>Tuntas Modul (8 Teratas)</h3><div class="donat"><canvas id="g3"></canvas></div></div>
 <div class="card"><h3>Teruskan kerja baik Anda!</h3><p>Pendampingan yang konsisten hari ini membantu peserta berhasil esok hari.</p></div>
 <button class="btn" onclick="pdfRekap()">${ikon('file-down')}Unduh PDF Rekap</button></section></div>`;
 $('#isi').insertAdjacentHTML('beforeend',statWilayah(rows));ic();
 if(!window.Chart)return;
 const donat=(id,labels,data,warna)=>new Chart($(id),{type:'doughnut',data:{labels,datasets:[{data,backgroundColor:warna}]},options:{animation:false,maintainAspectRatio:false,cutout:'68%',plugins:{legend:{position:'right'}}}});
 charts=[donat('#g1',st.map((s,i)=>`${s}: ${js[i]}`),js,['#22B455','#FB9A0B','#DC2626']),
 new Chart($('#g2'),{type:'bar',data:{labels:TAHAP.map(t=>t[0]),datasets:[{data:TAHAP.map(t=>n?rows.filter(t[1]).length*100/n:0),backgroundColor:W,borderRadius:6}]},options:{animation:false,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{max:100,beginAtZero:true}}}}),
 donat('#g3',[...rk].sort((a,b)=>b.j[1]-a.j[1]).slice(0,8).map(x=>`${x.k} (${persen(x.j[1],x.n)})`),[...rk].sort((a,b)=>b.j[1]-a.j[1]).slice(0,8).map(x=>x.j[1]),W)];
}
const IDENTITAS=['asal_sekolah','jenjang','asal_kabupaten','provinsi','angkatan'];
function kolomMenu(){const id=['simpkb_id','SIMPKB ID'],kl=['kelompok','Kelompok'];
 if(menu==='HasilUKPPPG')return[id,['nama_peserta','Nama Peserta'],['asal_sekolah','Asal Sekolah'],['jenjang','Jenjang'],['asal_kabupaten','Asal Kabupaten'],['provinsi','Provinsi'],['angkatan','Angkatan PPG'],...MENU[menu][1]];
 return menu==='Peserta'?[kl,['nama_panitia','Panitia'],['nama_pendamping','Pendamping 1'],['nama_pendamping2','Pendamping 2'],id,...MENU.Peserta[1].slice(1)]:[kl,id,['nama_peserta','Nama'],...MENU[menu][1]];}
const nilai=(r,k)=>k==='nama_panitia'||k==='nama_pendamping'||k==='nama_pendamping2'?(D.kelompok.find(g=>g.kelompok===r.Peserta.kelompok)||{})[k]||'':['simpkb_id','kelompok','nama_peserta'].includes(k)||menu==='Peserta'||menu==='HasilUKPPPG'&&IDENTITAS.includes(k)?r.Peserta[k]||'':(r[menu]||{})[k]||(MENU[menu][1].find(f=>f[0]===k)[2]||[''])[0];
function tersaring(){
 const q=cari.toLowerCase(),utama=MENU[menu][1].find(f=>f[2]);
 let a=status==='Terhapus'?D.rows.filter(r=>r.Peserta.deleted_at):aktif();
 if(status&&status!=='Terhapus')a=a.filter(r=>utama?(nilai(r,utama[0])||'Kosong')===status:!!nilai(r,'link_bukti_lulus')===(status==='Ada Bukti'));
 return a.filter(r=>(r.Peserta.simpkb_id+' '+r.Peserta.nama_peserta).toLowerCase().includes(q))
  .sort((x,y)=>nilai(x,urut[0]).localeCompare(nilai(y,urut[0]),'id',{numeric:true})*urut[1]||x.Peserta.kelompok.localeCompare(y.Peserta.kelompok,'id',{numeric:true})||x.Peserta.nama_peserta.localeCompare(y.Peserta.nama_peserta,'id'));
}
function statMenu(){
 const a=aktif(),n=a.length,h=f=>a.filter(f).length;
 const S={Pendaftaran:[['Total Ajuan',()=>true],['Disetujui',r=>r.Pendaftaran.status_ajuan==='Disetujui'],['Belum Disetujui',r=>(r.Pendaftaran.status_ajuan||'Belum Disetujui')==='Belum Disetujui'],['Ditolak',r=>r.Pendaftaran.status_ajuan==='Ditolak']],
  UKPPPG:[['Total Peserta',()=>true],['Sudah Daftar',r=>r.UKPPPG.daftar==='Ya'],['NIM Terbit',r=>r.UKPPPG.nim_terbit==='Ya'],['Belum Daftar',r=>r.UKPPPG.daftar!=='Ya']],
  UKin:[['Total Peserta',()=>true],['Perangkat',r=>r.UKin.up_perangkat==='Ya'],['Video Utuh',r=>r.UKin.up_video_utuh==='Ya'],['Video Edit',r=>r.UKin.up_video_edit==='Ya']],
  UTBK:[['Total Peserta',()=>true],['Sudah Daftar',r=>r.UTBK.daftar==='Ya'],['Sesi Pagi',r=>r.UTBK.waktu==='Pagi'],['Sesi Siang',r=>r.UTBK.waktu==='Siang']]}[menu];
 return S?`<div class="stat empat">${S.map(([l,f],i)=>kartu(l,h(f),persen(h(f),n),i,IKON[menu])).join('')}</div>`:'';
}
function halaman(){
 const u=MENU[menu][1].find(f=>f[2]),opsi=u?u[2].map(o=>o||'Kosong'):['Ada Bukti','Belum Ada Bukti'],adm=menu==='Peserta'&&D.user.peran==='Admin';
 if(adm)opsi.push('Terhapus');
 $('#isi').innerHTML=`<div><h2>${MENU[menu][0]}</h2><small>Kelola data dan progres peserta pendampingan PPG</small></div><div id="sm">${statMenu()}</div><div class="card alat"><input id="q" placeholder="Cari Nama / SIMPKB ID" aria-label="Cari" value="${esc(cari)}">
 <select id="st" aria-label="Status"><option value="">Semua status</option>${opsi.map(o=>`<option ${o===status?'selected':''}>${o}</option>`).join('')}</select>
 ${menu==='Peserta'?`<button class="btn" onclick="edit()">${ikon('user-plus')}Tambah Peserta</button>`:''}${adm?`<button class="btn putih" onclick="formImpor()">${ikon('upload')}Impor</button><button class="btn putih" onclick="pindah('Kelompok')">${ikon('contact')}Panitia &amp; Pendamping</button><button class="btn putih" onclick="excelNik()">${ikon('key-round')}Excel NIK lengkap</button>`:''}<button class="btn putih" onclick="excel()">${ikon('sheet')}Excel</button>${menu==='HasilUKPPPG'?`<button class="btn putih" onclick="pdfTabel()">${ikon('file-down')}PDF</button>`:''}<button class="btn putih" onclick="muat().catch(gagal)">${ikon('refresh-cw')}Segarkan</button></div><div id="tb"></div>`;
 $('#q').oninput=e=>{cari=e.target.value;hal=1;tabel();};$('#st').onchange=e=>{status=e.target.value;hal=1;tabel();};tabel();
}
const WARNA={Disetujui:'hijau',Sudah:'hijau',Tervalidasi:'hijau',Ditolak:'merahmuda',Belum:'kuning','Belum Disetujui':'kuning','Menunggu Validasi':'kuning'};
function sel(r,x,[k,l,o]){
 const v=nilai(r,k);
 if(k==='kelompok')return`<span class="pil">${esc(v)}</span>`;
 if(o&&menu!=='Peserta'){const mati=(k.startsWith('validasi')&&r.Modul['jurnal_m'+k.slice(-1)]!=='Ya')||(k==='nim_terbit'&&r.UKPPPG.daftar!=='Ya');
  return o===YA?`<input type="checkbox" aria-label="${l}" ${v==='Ya'?'checked':''} ${mati?'disabled':''} onchange="setel(${x},'${k}',this.checked?'Ya':'')">`
  :`<select class="pil ${WARNA[v]||''}" aria-label="${l}" ${mati?'disabled':''} onchange="setel(${x},'${k}',this.value)">${o.map(z=>`<option value="${z}" ${z===v?'selected':''}>${z||'Kosong'}</option>`).join('')}</select>`;}
 return /^https:\/\//.test(v)?`<a href="${esc(v)}" target="_blank" rel="noopener">${esc(v.slice(8,32))}... ${ikon('external-link')}</a>`:esc(v||'-');
}
function setel(x,k,v){
 const r=D.rows[x],sheet=menu,obj=r[sheet],d={[k]:v};
 if(sheet==='Modul'&&k.startsWith('jurnal')&&!v)d['validasi_m'+k.slice(-1)]='';
 if(sheet==='UKPPPG'&&k==='daftar'&&!v)d.nim_terbit='';
 Object.assign(obj,d);$('#sm').innerHTML=statMenu();tabel();
 kirim(()=>call('simpan',T,sheet,r.Peserta.simpkb_id,d,obj.updated_at||'').then(t=>obj.updated_at=t));
}
function tabel(){
 const a=tersaring(),K=kolomMenu(),max=Math.max(1,Math.ceil(a.length/25));hal=Math.min(hal,max);
 const nomor=[...new Set([1,hal-1,hal,hal+1,max])].filter(n=>n>0&&n<=max);
 $('#tb').innerHTML=`<div class="card tabel"><table class="data"><thead><tr><th>No</th>${K.map(k=>`<th onclick="sortir('${k[0]}')">${k[1]}</th>`).join('')}<th>Aksi</th></tr></thead><tbody>${a.slice((hal-1)*25,hal*25).map((r,i)=>{const x=D.rows.indexOf(r);
 return`<tr><td data-l="No">${(hal-1)*25+i+1}</td>${K.map(k=>`<td data-l="${k[1]}">${sel(r,x,k)}</td>`).join('')}
 <td class="aksi" data-l="Aksi">${r.Peserta.deleted_at?`<button class="btn" onclick="buang(${x},true)">Pulihkan</button>`:`<button class="ikon" aria-label="Edit" onclick="edit(${x})">${ikon('pencil')}</button>${menu==='Peserta'?`<button class="ikon" aria-label="Hapus" onclick="buang(${x})">${ikon('trash-2')}</button>`:''}`}</td></tr>`;}).join('')}</tbody></table></div>
 <div class="alat">Menampilkan ${a.slice((hal-1)*25,hal*25).length} dari ${a.length} data (25 baris/halaman)<span style="margin-left:auto"></span>${nomor.map(n=>`<button class="btn ${n===hal?'':'putih'}" onclick="hal=${n};tabel()">${n}</button>`).join('')}</div>`;ic();
}
function halKelompok(){
 const jumlah={};D.rows.filter(r=>!r.Peserta.deleted_at).forEach(r=>jumlah[r.Peserta.kelompok]=(jumlah[r.Peserta.kelompok]||0)+1);
 $('#isi').innerHTML=`<div><h2>Manajemen Kelompok</h2><small>${D.kelompok.length} dari 100 kelompok</small></div>
 <div class="card alat"><button class="btn" onclick="formKelompok()">${ikon('plus')}Tambah Kelompok</button>
 <input id="jml" type="number" min="1" max="100" placeholder="Contoh: 20" aria-label="Jumlah kelompok"><button class="btn ungu" onclick="buatBanyak()">Buat sampai nomor ini</button></div>
 <div class="card tabel"><table class="data"><thead><tr><th>Kelompok</th><th>Nama Panitia</th><th>Pendamping 1</th><th>Pendamping 2</th><th>Peserta</th><th>Aksi</th></tr></thead><tbody>${D.kelompok.map((k,i)=>`<tr><td data-l="Kelompok"><span class="pil">${esc(k.kelompok)}</span></td><td data-l="Panitia">${esc(k.nama_panitia||'-')}</td><td data-l="Pendamping">${esc(k.nama_pendamping||'-')}</td><td data-l="Pendamping 2">${esc(k.nama_pendamping2||'-')}</td><td data-l="Peserta">${jumlah[k.kelompok]||0}</td><td data-l="Aksi"><button class="ikon" aria-label="Edit" onclick="formKelompok(${i})">${ikon('pencil')}</button></td></tr>`).join('')}</tbody></table></div>`;
}
function formKelompok(i){
 const g=D.kelompok[i];let n=1;while(D.kelompok.some(k=>k.kelompok==='Kelompok '+n))n++;
 dlg.innerHTML=`<form id="fg"><h3>${g?'Edit':'Tambah'} Kelompok</h3><label>Nama kelompok<input name="kelompok" required value="${esc(g?g.kelompok:'Kelompok '+n)}" ${g?'readonly':''}></label><label>Nama Panitia<input name="nama_panitia" value="${esc(g?g.nama_panitia:'')}"></label><label>Nama Pendamping 1<input name="nama_pendamping" value="${esc(g?g.nama_pendamping:'')}"></label><label>Nama Pendamping 2<input name="nama_pendamping2" value="${esc(g?g.nama_pendamping2:'')}"></label><button class="btn">Simpan</button> <button type="button" class="btn merah" onclick="dlg.close()">Batal</button></form>`;
 dlg.showModal();
 $('#fg').onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));
  if(!g&&D.kelompok.some(k=>k.kelompok.toLowerCase()===d.kelompok.trim().toLowerCase()))return toast('Nama kelompok sudah ada');
  dlg.close();try{await call('simpanKelompok',T,d);toast('Tersimpan');await muat();}catch(x){gagal(x);}};
}
async function buatBanyak(){
 const n=Number($('#jml').value);if(!Number.isInteger(n)||n<1||n>100)return toast('Isi angka 1 sampai 100');
 try{const t=await call('buatKelompok',T,n);toast(t+' kelompok baru dibuat');await muat();}catch(e){gagal(e);}
}
function sortir(k){urut=[k,urut[0]===k?-urut[1]:1];tabel();}
function edit(x){
 const baru=x===undefined,r=baru?null:D.rows[x],fields=[...MENU[menu][1]];
 if(baru)fields.unshift(['simpkb_id','SIMPKB ID']);
 dlg.innerHTML=`<form id="f"><h3>${baru?'Tambah peserta':esc(r.Peserta.nama_peserta)}</h3>${fields.map(([k,l,o])=>{
  if(k==='kelompok')o=D.kelompok.map(g=>g.kelompok);const v=baru?'':nilai(r,k);
  return`<label>${l}${o?`<select name="${k}">${o.map(z=>`<option value="${esc(z)}" ${z===v?'selected':''}>${esc(z||'Kosong')}</option>`).join('')}</select>`:`<input name="${k}" value="${esc(v)}">`}</label>`;}).join('')}
 <button class="btn">Simpan</button> <button type="button" class="btn merah" onclick="dlg.close()">Batal</button></form>`;
 dlg.showModal();
 $('#f').onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));
  if(Object.entries(v).some(([k,z])=>k.startsWith('link')&&z&&!z.startsWith('https://')))return toast('Tautan harus diawali https://');
  dlg.close();
  if(baru){toast('Menyimpan...');kirim(()=>call('simpan',T,'Peserta',v.simpkb_id.trim(),v,'',true).then(muat));return;}
  const id=r.Peserta.simpkb_id,sheet=menu,obj=r[sheet];if(sheet==='Modul')[1,2,3].forEach(i=>{if(v['jurnal_m'+i]!=='Ya')v['validasi_m'+i]='';});if(sheet==='UKPPPG'&&v.daftar!=='Ya')v.nim_terbit='';Object.assign(obj,v);render();toast('Tersimpan, menyinkronkan...');
  kirim(()=>call('simpan',T,sheet,id,v,obj.updated_at||'').then(t=>{obj.updated_at=t;if(sheet==='Peserta'&&v.nik.includes('*')===false)return muat();}));
 };
}
function buang(x,pulih){
 const p=D.rows[x].Peserta;if(!confirm((pulih?'Pulihkan ':'Hapus ')+p.nama_peserta+'?'))return;
 p.deleted_at=pulih?'':'x';render();kirim(()=>call('hapus',T,p.simpkb_id,!!pulih).then(t=>p.updated_at=t));
}
/* antrean: simpan berurutan agar versi data tidak bentrok sendiri */
function kirim(f){antre=antre.then(f).catch(gagal);}
function gagal(e){if(/SESI_HABIS/.test(e.message)){keluar();return toast('Sesi berakhir, masuk lagi.');}toast('Gagal: '+e.message);if(T)muat().catch(()=>{});}
function excel(nik){
 const K=kolomMenu(),wb=XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([K.map(k=>k[1]),...tersaring().map(r=>K.map(k=>k[0]==='nik'&&nik&&nik[r.Peserta.simpkb_id]||nilai(r,k[0])))]),menu);
 XLSX.writeFile(wb,'SIDamping_'+menu+'.xlsx');
}

let AKUN=[];
async function pengguna(){
 if(AKUN.length)gambarAkun();else $('#isi').innerHTML='<p>Memuat akun...</p>';
 try{AKUN=await call('daftarAkun',T);}catch(e){return gagal(e);}
 if(menu==='Pengguna')gambarAkun();
}
function gambarAkun(){
 $('#isi').innerHTML=`<div><h2>Manajemen Pengguna</h2><small>Kelola akun, peran, kelompok, dan status aktif</small></div><div class="alat"><button class="btn" onclick="formAkun()">Tambah akun</button></div><div class="card tabel"><table class="data"><thead><tr><th>Nama</th><th>Username</th><th>Peran</th><th>Kelompok</th><th>Aktif</th><th>Aksi</th></tr></thead><tbody>${AKUN.map((u,i)=>`<tr>${[['Nama',u.nama],['Username',u.username],['Peran',u.peran],['Kelompok',u.kelompok||'-'],['Aktif',u.aktif]].map(([l,v])=>`<td data-l="${l}">${esc(v)}</td>`).join('')}<td data-l="Aksi"><button class="ikon" title="Reset password" onclick="akun(${i},'reset')">${ikon('key-round')}</button><button class="ikon" title="Unggah foto" onclick="pilihFoto(${i})">${ikon('camera')}</button><button class="ikon" title="${u.aktif==='Ya'?'Nonaktifkan':'Aktifkan'}" onclick="akun(${i},'status')">${ikon(u.aktif==='Ya'?'toggle-right':'toggle-left')}</button></td></tr>`).join('')}</tbody></table></div>`;ic();
}
function tampilSandi(u,pw){dlg.innerHTML=`<h3>Password sementara ${esc(u)}</h3><p><b>${esc(pw)}</b></p><p>Catat sekarang. Password ini hanya tampil sekali.</p><button class="btn" onclick="dlg.close()">Tutup</button>`;dlg.showModal();}
async function akun(i,aksi){
 const u=AKUN[i];if(!confirm((aksi==='reset'?'Reset password ':'Ubah status ')+u.username+'?'))return;
 try{const pw=await call('ubahAkun',T,u.id,aksi);if(pw)tampilSandi(u.username,pw);pengguna();}catch(e){gagal(e);}
}
function formAkun(){
 dlg.innerHTML=`<form id="fa"><h3>Tambah akun</h3><label>Nama<input name="nama" required></label><label>Username<input name="username" required></label><label>Peran<select name="peran"><option>Pendamping</option><option>Admin</option></select></label><label>Kelompok<select name="kelompok">${D.kelompok.map(k=>`<option>${esc(k.kelompok)}</option>`).join('')}</select></label><button class="btn">Simpan</button> <button type="button" class="btn merah" onclick="dlg.close()">Batal</button></form>`;
 dlg.showModal();
 $('#fa').onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target)),b=e.submitter;b.disabled=true;
  try{const pw=await call('tambahPengguna',T,d);dlg.close();tampilSandi(d.username,pw);pengguna();}catch(x){b.disabled=false;alert(x.message);}};
}
const KOL=['simpkb_id','kelompok','nik','nama_peserta','jk','asal_sekolah','asal_kabupaten','bidang_studi','lptk_ppg','angkatan','jenjang','provinsi'];
let IMPOR=[];
function templat(){
 const ws=XLSX.utils.aoa_to_sheet([KOL]);
 for(let r=1;r<=500;r++)[0,2,9].forEach(c=>ws[XLSX.utils.encode_cell({r,c})]={t:'s',v:'',z:'@'});
 ws['!ref']='A1:L501';const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Peserta');XLSX.writeFile(wb,'Template_Peserta.xlsx');
}
function formImpor(){
 IMPOR=[];
 dlg.innerHTML=`<h3>Impor peserta</h3><p>Maksimal 500 baris. Kolom NIK wajib berformat teks.</p><button class="btn" onclick="templat()">Unduh template</button><label>Berkas Excel<input type="file" accept=".xlsx" onchange="pratinjau(this.files[0])"></label><div id="pv"></div><button class="btn" id="kirimImpor" onclick="impor()" disabled>Impor</button> <button class="btn merah" onclick="dlg.close()">Batal</button>`;
 dlg.showModal();
}
async function pratinjau(f){
 if(!f)return;
 const wb=XLSX.read(await f.arrayBuffer()),data=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:''});
 const ada=new Set(D.rows.map(r=>r.Peserta.simpkb_id)),kel=new Set(D.kelompok.map(k=>k.kelompok)),salah=[];
 IMPOR=[];
 data.forEach((x,i)=>{
  if(KOL.every(k=>String(x[k]??'').trim()===''))return;
  const o={};KOL.forEach(k=>o[k]=String(x[k]??'').trim());o.jk=o.jk.toUpperCase();o.jenjang=o.jenjang.toUpperCase();
  const e=!o.simpkb_id?'SIMPKB ID kosong':ada.has(o.simpkb_id)?'SIMPKB ID ganda':!kel.has(o.kelompok)?'Kelompok tidak ada':typeof x.nik==='number'?'NIK bukan teks':!/^\d{16}$/.test(o.nik)?'NIK bukan 16 digit':!o.nama_peserta?'Nama kosong':!['L','P'].includes(o.jk)?'JK harus L/P':'';
  if(e)salah.push(`Baris ${i+2}: ${e}`);else{ada.add(o.simpkb_id);IMPOR.push(o);}
 });
 $('#pv').innerHTML=`<p><b>${IMPOR.length}</b> siap diimpor, <b>${salah.length}</b> bermasalah.</p><ul>${salah.slice(0,20).map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`;
 $('#kirimImpor').disabled=!IMPOR.length||IMPOR.length>500;
}
async function impor(){
 $('#kirimImpor').disabled=true;
 try{const r=await call('imporPeserta',T,IMPOR);dlg.close();toast(`${r.masuk} masuk, ${r.lewat} dilewati`);await muat();}catch(e){dlg.close();gagal(e);}
}

function statWilayah(rows){
 const kunci=s=>String(s||'').trim().toLowerCase(),kab={},jen={};
 rows.forEach(r=>{const p=r.Peserta,k=kunci(p.asal_kabupaten);
  (kab[k]=kab[k]||{l:String(p.asal_kabupaten||'').trim()||'Belum diisi',n:0}).n++;
  if(kunci(p.asal_sekolah)){const j=String(p.jenjang||'').trim().toUpperCase()||'Belum diisi';(jen[j]=jen[j]||new Set()).add(kunci(p.asal_sekolah)+'|'+k);}});
 const tabel=(judul,h1,h2,isi)=>`<div class="card tabel" style="max-height:420px;overflow:auto"><h3 style="padding:16px 16px 0">${judul}</h3><table><tr><th>${h1}</th><th>${h2}</th></tr>${isi.map(([l,n])=>`<tr><td>${esc(l)}</td><td>${n}</td></tr>`).join('')}<tr><td><b>Total</b></td><td><b>${isi.reduce((a,x)=>a+x[1],0)}</b></td></tr></table></div>`;
 return `<div class="duatabel">${tabel('Jumlah peserta tiap kabupaten','Kabupaten','Peserta',Object.values(kab).map(x=>[x.l,x.n]).sort((a,b)=>b[1]-a[1]))}${tabel('Jumlah sekolah tiap jenjang','Jenjang','Sekolah',Object.entries(jen).map(([l,s])=>[l,s.size]).sort((a,b)=>b[1]-a[1]))}</div>`;
}
function pdfTabel(){
 if(!window.jspdf)return toast('Pustaka PDF belum termuat. Muat ulang halaman.');
 const K=kolomMenu(),doc=new jspdf.jsPDF({orientation:'landscape'});
 doc.setFontSize(14);doc.text('HASIL UKPPPG',148.5,14,{align:'center'});
 doc.autoTable({startY:20,theme:'grid',head:[['No',...K.map(k=>k[1])]],body:tersaring().map((r,i)=>[i+1,...K.map(k=>nilai(r,k[0])||'-')]),styles:{fontSize:8,overflow:'linebreak'},headStyles:{fillColor:[17,27,78]},columnStyles:{9:{cellWidth:55}}});
 doc.save('Hasil_UKPPPG_'+new Date().toISOString().slice(0,10)+'.pdf');
}

function pdfRekap(){
 if(!window.jspdf)return toast('Pustaka PDF belum termuat. Muat ulang halaman.');
 const doc=new jspdf.jsPDF({orientation:'landscape',unit:'mm',format:'a4'});
 const rows=aktif(),kel=D.kelompok.filter(k=>!$('#fk').value||k.kelompok===$('#fk').value);
 const sel=(n,t)=>`${n} (${persen(n,t)})`;
 const body=kel.map(k=>{const r=rows.filter(x=>x.Peserta.kelompok===k.kelompok);
  return[k.kelompok,[k.nama_pendamping,k.nama_pendamping2].filter(Boolean).join('\n'),r.length,...TAHAP.map(t=>sel(r.filter(t[1]).length,r.length)),''];});
 const tgl=new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});
 doc.setFontSize(14);doc.text('REKAP PENDAMPINGAN PPG GURU TERTENTU - MSI',148.5,15,{align:'center'});
 doc.setFontSize(10);doc.text(`Tanggal cetak: ${tgl}    Angkatan: ${$('#fang').value||'Semua'}    Dicetak oleh: ${D.user.nama}`,14,23);
 doc.autoTable({startY:28,theme:'grid',head:[['Kelompok','Pendamping','Peserta',...TAHAP.map(t=>t[0]),'Tanda Tangan']],body,
  foot:[['Total','',rows.length,...TAHAP.map(t=>sel(rows.filter(t[1]).length,rows.length)),'']],showFoot:'lastPage',
  styles:{fontSize:9,minCellHeight:11,valign:'middle'},headStyles:{fillColor:[17,27,78]},footStyles:{fillColor:[229,231,235],textColor:20},
  columnStyles:{8:{cellWidth:35}}});
 let y=doc.lastAutoTable.finalY+12;
 if(y>165){doc.addPage();y=25;}
 doc.text(['Mengetahui,','Ketua Panitia','','','','(..........................................)'],210,y);
 doc.save('Rekap_SIDamping_'+new Date().toISOString().slice(0,10)+'.pdf');
}

function garis(a){
 if(!a||a.length<2)return '-';
 const p=a.map((v,i)=>`${i*80/(a.length-1)},${22-v/5}`).join(' ');
 return `<svg width="84" height="24" viewBox="-2 0 84 24" role="img" aria-label="${a[0]}% ke ${a[a.length-1]}%"><polyline points="${p}" fill="none" stroke="${a[a.length-1]<a[0]?'#DC2626':'#15803D'}" stroke-width="2"/></svg>`;
}
async function excelNik(){
 if(!confirm('Berkas berisi NIK lengkap. Lanjutkan?'))return;
 try{excel(await call('nikLengkap',T));}catch(e){gagal(e);}
}
function pilihFoto(i){
 const f=document.createElement('input');f.type='file';f.accept='image/*';
 f.onchange=async()=>{const x=f.files[0];if(!x)return;if(x.size>2*1024*1024)return toast('Foto maksimal 2 MB');
  try{const g=await createImageBitmap(x),c=document.createElement('canvas'),s=Math.min(g.width,g.height);c.width=c.height=160;
   c.getContext('2d').drawImage(g,(g.width-s)/2,(g.height-s)/2,s,s,0,0,160,160);
   await call('simpanFoto',T,AKUN[i].id,c.toDataURL('image/jpeg',.8));toast('Foto tersimpan');await muat();}catch(e){gagal(e);}};
 f.click();
}

/* pulihkan sesi setelah halaman dimuat ulang */
try{T=sessionStorage.getItem('sd_token');}catch(e){}
if(T){
 try{const c=sessionStorage.getItem('sd_data');if(c){D=JSON.parse(c);tampil();}}catch(e){}
 muat().catch(gagal);
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');

/* zoom tabel 60%-150%, diingat di perangkat ini */
let Z=100;try{Z=+localStorage.getItem('sd_zoom')||100;}catch(e){}
function zum(a){
 Z=a?Math.min(150,Math.max(60,Z+a*10)):100;
 document.documentElement.style.setProperty('--z',Z/100);$('#zv').textContent=Z+'%';
 try{localStorage.setItem('sd_zoom',Z);}catch(e){}
}
document.documentElement.style.setProperty('--z',Z/100);$('#zv').textContent=Z+'%';