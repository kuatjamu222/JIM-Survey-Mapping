/* JIM Survey Mapping v1.0 — Create by JIM */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[<&>"]/g,c=>({'<':'&lt;','&':'&amp;','>':'&gt;','"':'&quot;'}[c]));
const xml=s=>new DOMParser().parseFromString(s,'text/xml');
function toast(m){const t=$('#toast');t.textContent=m;t.classList.remove('hidden');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.add('hidden'),3500)}
/* ---------- IndexedDB ---------- */
const DB={open(){return new Promise(r=>{const q=indexedDB.open('jim-survey',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>{this.db=q.result;r()}})},
get(k){return new Promise(r=>{const q=this.db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>r(q.result);q.onerror=()=>r()})},
set(k,v){return new Promise(r=>{const t=this.db.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=r;t.onerror=r})}};
let S={theme:'dark',unit:'m',fmt:'DD',datum:'WGS84',zone:'auto',gps:'high',icon:'pin',labels:true,scale:true,compass:true,surveyor:''};
let FC=[],MAPS=[];const ovl={};
/* ---------- Peta & basemap ---------- */
const g=s=>`https://mt1.google.com/vt/lyrs=${s}&x={x}&y={y}&z={z}`,esri=s=>`https://server.arcgisonline.com/ArcGIS/rest/services/${s}/MapServer/tile/{z}/{y}/{x}`;
const BASE={'OpenStreetMap Standard':'https://tile.openstreetmap.org/{z}/{x}/{y}.png','OpenStreetMap Humanitarian':'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
'Esri World Imagery':esri('World_Imagery'),'Esri World Topo':esri('World_Topo_Map'),'Google Roadmap':g('m'),'Google Satellite':g('s'),'Google Hybrid':g('y'),'Google Terrain':g('p'),
'CartoDB Dark Matter':'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png','CartoDB Positron':'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
'OpenTopoMap':'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png','USGS Topo':'https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}'};
const Bing=L.TileLayer.extend({getTileUrl(c){let q='';for(let i=c.z;i>0;i--){let d=0;const m=1<<(i-1);if(c.x&m)d++;if(c.y&m)d+=2;q+=d}return`https://ecn.t0.tiles.virtualearth.net/tiles/a${q}.jpeg?g=1`}});
const map=L.map('map',{preferCanvas:true}).setView([-2.5,117],5);map.createPane('pdf').style.zIndex=350;
const bl={};for(const k in BASE)bl[k]=L.tileLayer(BASE[k],{maxZoom:20,maxNativeZoom:19,subdomains:'abc'});bl['Bing Aerial']=new Bing('',{maxZoom:20,maxNativeZoom:19});
bl['Google Hybrid'].addTo(map);
const data=L.featureGroup().addTo(map);L.control.layers(bl,{'Data Survei':data},{position:'topright'}).addTo(map);
const sc=L.control.scale({imperial:false,maxWidth:150}).addTo(map);
const cp=L.control({position:'topright'});cp.onAdd=()=>{const d=L.DomUtil.create('div','compass');d.innerHTML='<b>N</b>▲';return d};cp.addTo(map);
map.addControl(new L.Control.Draw({position:'topleft',edit:false,draw:{polyline:{},polygon:{},rectangle:{},circle:{},marker:{},circlemarker:false}}));
function fullS(){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})}
/* ---------- Koordinat ---------- */
const utmDef=(z,south)=>`+proj=utm +zone=${z}${south?' +south':''} +datum=WGS84 +units=m +no_defs`;
function utm(lat,lon,zs){zs=zs||(S.zone==='auto'?(Math.floor((lon+180)/6)+1)+(lat<0?'S':'N'):S.zone);const z=parseInt(zs),south=!/n$/i.test(zs.trim());const[e,n]=proj4('WGS84',utmDef(z,south),[lon,lat]);return{e,n,z:z+(south?'S':'N')}}
function fromUTM(e,n,zs){zs=String(zs).trim();return proj4(utmDef(parseInt(zs),!/n$/i.test(zs)),'WGS84',[+e,+n])}
const dms=(v,p,n)=>{const a=Math.abs(v),d=Math.floor(a),mf=(a-d)*60,m=Math.floor(mf);return`${d}°${m}'${((mf-m)*60).toFixed(2)}"${v<0?n:p}`};
const mgrs=(la,lo)=>{try{return proj4.mgrs.forward([lo,la],5)}catch(e){return'-'}};
function fmtAll(la,lo){const u=utm(la,lo);return{dd:`${la.toFixed(6)}, ${lo.toFixed(6)}`,dms:`${dms(la,'N','S')} ${dms(lo,'E','W')}`,utm:`${u.z} ${u.e.toFixed(1)}E ${u.n.toFixed(1)}N`,mgrs:mgrs(la,lo)}}
const fmtD=m=>S.unit==='ft'?(m*3.28084).toFixed(1)+' ft':m>=1000?(m/1000).toFixed(3)+' km':m.toFixed(1)+' m';
const fmtA=a=>S.unit==='ft'?(a*10.7639).toFixed(0)+' ft²':a>=1e4?(a/1e4).toFixed(3)+' ha':a.toFixed(1)+' m²';
function showC(ll){const c=fmtAll(ll.lat,ll.lng),k=S.fmt.toLowerCase();$('#coord').textContent=[c[k],...['dd','dms','utm','mgrs'].filter(x=>x!==k).map(x=>c[x])].join('  |  ')}
map.on('mousemove',e=>showC(e.latlng));map.on('move',()=>showC(map.getCenter()));
/* ---------- Data fitur ---------- */
function addF(f,layer){const p=f.properties=Object.assign({name:'',desc:''},f.properties||{});p.id='f'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
p.layer=p.layer||layer||'Digitasi';p.date=p.date||new Date().toISOString().slice(0,10);p.surveyor=p.surveyor||S.surveyor;
p.type=f.geometry.type.replace('Multi','').replace('LineString','Line');FC.push(f)}
const icon=c=>L.divIcon({className:'',html:`<div class="ic ic-${S.icon}" style="background:${c||'#ff3b30'}"></div>`,iconSize:[18,18],iconAnchor:[9,S.icon==='pin'?20:9]});
function render(){data.clearLayers();const many=FC.length>2000;
L.geoJSON({type:'FeatureCollection',features:FC},{pointToLayer:(f,ll)=>many?L.circleMarker(ll,{radius:5,color:'#fff',weight:1,fillColor:f.properties.color||'#ff3b30',fillOpacity:1}):L.marker(ll,{icon:icon(f.properties.color)}),
style:f=>({color:f.properties.color||f.properties.stroke||'#ff6b1a',weight:3,fillOpacity:.2}),
onEachFeature:(f,l)=>{const p=f.properties;let h=`<b>${esc(p.name||'(tanpa nama)')}</b><br>${p.type} — ${esc(p.layer)}<br>${esc(p.desc)}`;const c=turf.centroid(f).geometry.coordinates,a=fmtAll(c[1],c[0]);
h+=`<hr>DD: ${a.dd}<br>DMS: ${a.dms}<br>UTM: ${a.utm}<br>MGRS: ${a.mgrs}<br>${p.date||''} ${esc(p.surveyor||'')}<br><button onclick="ed('${p.id}')">✏️ Edit</button> <button onclick="setT('${p.id}')">🎯 Navigasi</button>`;
l.bindPopup(h);if(S.labels&&p.name&&!many)l.bindTooltip(esc(p.name),{permanent:true,direction:'right',className:'lbl',offset:[8,0]})}}).eachLayer(l=>data.addLayer(l));DB.set('fc',FC)}
const fit=()=>{if(data.getLayers().length)map.fitBounds(data.getBounds(),{maxZoom:17})};
const fid=id=>FC.find(f=>f.properties.id===id);
map.on(L.Draw.Event.CREATED,e=>{let f=e.layer.toGeoJSON(),m='';if(e.layerType==='circle')f=turf.circle(f.geometry.coordinates,e.layer.getRadius()/1000,{steps:64});
if(f.geometry.type==='LineString'){const c=f.geometry.coordinates;m=`Panjang ${fmtD(turf.length(f)*1000)}, Azimuth ${((turf.bearing(c[0],c[c.length-1])+360)%360).toFixed(1)}°`}
if(f.geometry.type==='Polygon')m=`Luas ${fmtA(turf.area(f))}, Keliling ${fmtD(turf.length(turf.polygonToLine(f))*1000)}`;
if(m)toast(m);const n=prompt('Nama fitur'+(m?` (${m})`:''),'');if(n===null)return;f.properties={name:n,desc:m};addF(f);render()});
/* ---------- GPS, Survey Mode, Stake Out ---------- */
let pos=null,me,meC,wid=null,trk=null,trkL,trkD=0,tgt=null;
function watch(){if(wid!==null)return;wid=navigator.geolocation.watchPosition(p=>{pos=p.coords;const ll=[pos.latitude,pos.longitude];
if(!me){me=L.circleMarker(ll,{radius:8,color:'#fff',weight:3,fillColor:'#1e6fff',fillOpacity:1}).addTo(map);meC=L.circle(ll,{radius:pos.accuracy,color:'#1e6fff',weight:1,fillOpacity:.15}).addTo(map);map.setView(ll,17)}
me.setLatLng(ll);meC.setLatLng(ll).setRadius(pos.accuracy);
if(trk){const l=trk[trk.length-1];if(!l||map.distance(l,ll)>3){if(l)trkD+=map.distance(l,ll);trk.push(ll);trkL.setLatLngs(trk)}}hud()},
e=>toast('GPS: '+e.message),{enableHighAccuracy:S.gps!=='saver',maximumAge:S.gps==='high'?0:15000,timeout:30000})}
function locate(){if(!pos){watch();toast('Mencari sinyal GPS...')}else map.setView([pos.latitude,pos.longitude],Math.max(map.getZoom(),17))}
function survey(){if(trk){if(trk.length>1&&confirm(`Simpan track (${fmtD(trkD)}) sebagai Line?`)){addF({type:'Feature',geometry:{type:'LineString',coordinates:trk.map(p=>[p[1],p[0]])},properties:{name:'Track '+new Date().toLocaleString('id'),desc:'Jarak '+fmtD(trkD)}},'Track GPS');render()}
map.removeLayer(trkL);trk=null;$('#svB').classList.remove('on');hud();return}
trk=[];trkD=0;trkL=L.polyline([],{color:'#00e0ff',weight:4}).addTo(map);$('#svB').classList.add('on');watch();toast('Survey Mode aktif — track direkam');hud()}
function hud(){let h='';if(trk)h+=`🔴 REC ${fmtD(trkD)}`;
if(tgt){if(pos){const a=[pos.longitude,pos.latitude],d=turf.distance(a,tgt.c)*1000,az=(turf.bearing(a,tgt.c)+360)%360;h+=` 🎯 ${esc(tgt.n)}: ${fmtD(d)} Az ${az.toFixed(1)}° <span class="ar" style="transform:rotate(${az}deg)">⬆</span>`}else h+=' 🎯 Menunggu GPS...';h+=' <button onclick="tgt=null;hud()">✕</button>'}
$('#hud').innerHTML=h}
function setT(id){const f=fid(id);tgt={n:f.properties.name||'Target',c:turf.centroid(f).geometry.coordinates};closeP();map.closePopup();watch();hud();toast('Panah menunjuk arah relatif utara peta')}
function stakeP(){const p=FC.filter(f=>f.properties.type==='Point');openP('Stake Out / Navigasi Titik',p.length?p.slice(0,300).map(f=>`<button class="btn alt" onclick="setT('${f.properties.id}')">🎯 ${esc(f.properties.name||'(tanpa nama)')}</button>`).join(''):'Belum ada titik. Tambahkan titik dengan tombol penanda di kiri peta.')}
/* ---------- Import data ---------- */
function importP(){openP('Import Data',`<label class="btn">📂 Pilih File<input type="file" multiple hidden accept=".xlsx,.xls,.csv,.dxf,.zip,.kml,.kmz,.geojson,.json,.gpx" onchange="[...this.files].forEach(importFile)"></label>
<p><small>Excel/CSV kolom: Nama, Latitude, Longitude, UTM_E, UTM_N, Zona (mis. 50S / 50N), Keterangan, Tipe (Point/Line/Polygon). Baris Line/Polygon dengan Nama sama digabung berurutan. Shapefile: .zip berisi .shp .shx .dbf .prj. DXF: POINT, LINE, LWPOLYLINE, CIRCLE, TEXT.</small></p>`)}
async function importFile(file){const ext=file.name.toLowerCase().split('.').pop(),ly=file.name;let gj;
try{if(['xlsx','xls','csv'].includes(ext)){const wb=XLSX.read(await file.arrayBuffer());return importRows(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]),ly)}
if(ext==='zip')gj=await shp(await file.arrayBuffer());
else if(ext==='kmz'){const z=await JSZip.loadAsync(file),k=Object.keys(z.files).find(f=>f.toLowerCase().endsWith('.kml'));gj=toGeoJSON.kml(xml(await z.file(k).async('string')))}
else if(ext==='kml')gj=toGeoJSON.kml(xml(await file.text()));
else if(ext==='gpx')gj=toGeoJSON.gpx(xml(await file.text()));
else if(ext==='dxf')gj=dxfIn(await file.text());else gj=JSON.parse(await file.text());
let n=0;[].concat(gj).flatMap(x=>x.features||[x]).forEach(f=>{if(!f.geometry)return;const p=f.properties=f.properties||{};
p.name=p.name||p.Nama||p.NAMA||p.NAME||'';p.desc=p.desc||p.description||p.Keterangan||'';p.color=p.color||p.stroke||p['marker-color'];addF(f,(p.layer?ly+' / '+p.layer:ly));n++});
render();fit();toast(n+' fitur diimport dari '+file.name)}catch(e){toast('Gagal import '+file.name+': '+e.message)}}
function importRows(rows,ly){const grp={};let n=0;rows.forEach(r=>{const k=o=>{for(const x of o){const f=Object.keys(r).find(y=>y.trim().toLowerCase()===x);if(f!=null&&r[f]!=='')return r[f]}};
let la=parseFloat(k(['latitude','lat'])),lo=parseFloat(k(['longitude','lon','long'])),e=k(['utm_e','easting']),no=k(['utm_n','northing']),z=k(['zona','zone']);
if((isNaN(la)||isNaN(lo))&&e&&no&&z)[lo,la]=fromUTM(e,no,z);if(isNaN(la)||isNaN(lo))return;
const t=String(k(['tipe','type'])||'Point').toLowerCase(),nm=String(k(['nama','name'])??''),ds=k(['keterangan','desc'])||'';
if(t==='point'){addF({type:'Feature',geometry:{type:'Point',coordinates:[lo,la]},properties:{name:nm,desc:ds}},ly);n++}else(grp[t+'|'+nm]=grp[t+'|'+nm]||{t,nm,ds,c:[]}).c.push([lo,la])});
Object.values(grp).forEach(g=>{const poly=g.t==='polygon'&&g.c.length>2;if(poly)g.c.push(g.c[0]);addF({type:'Feature',geometry:poly?{type:'Polygon',coordinates:[g.c]}:{type:'LineString',coordinates:g.c},properties:{name:g.nm,desc:g.ds}},ly);n++});
render();fit();toast(n+' fitur diimport')}
function dxfIn(t){const L2=t.split(/\r?\n/).map(s=>s.trim()),F=[],zs=prompt('Zona UTM koordinat DXF (mis. 50S). Kosongkan jika koordinat Lat/Lon:',utm(map.getCenter().lat,map.getCenter().lng).z);
const cv=(x,y)=>zs?fromUTM(x,y,zs):[x,y];let i=L2.indexOf('ENTITIES');const T=['POINT','LINE','LWPOLYLINE','CIRCLE','TEXT'];
while(i>0&&i<L2.length-1){if(L2[i]==='0'&&T.includes(L2[i+1])){const ty=L2[i+1],o={x:[],y:[],ly:'0',f:0};i+=2;
while(i<L2.length-1&&L2[i]!=='0'){const c=L2[i],v=L2[i+1];if(c==='8')o.ly=v;if(c==='10'||c==='11')o.x.push(+v);if(c==='20'||c==='21')o.y.push(+v);if(c==='40')o.r=+v;if(c==='1')o.t=v;if(c==='70')o.f=+v;i+=2}
const p=o.x.map((x,j)=>cv(x,o.y[j])),pr={layer:o.ly,name:o.t||''};if(!p.length)continue;
if(ty==='POINT'||ty==='TEXT')F.push(turf.point(p[0],pr));else if(ty==='CIRCLE')F.push(turf.circle(p[0],zs?o.r/1000:o.r*111,{steps:48,properties:pr}));
else if(p.length>1)F.push((o.f&1)&&p.length>2?turf.polygon([[...p,p[0]]],pr):turf.lineString(p,pr))}else i++}
return{type:'FeatureCollection',features:F}}
/* ---------- Import PDF (My Maps) ---------- */
pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const mp=id=>MAPS.find(m=>m.id==id),saveMaps=()=>DB.set('maps',MAPS);
function addOvl(m){ovl[m.id]=L.imageOverlay(m.img,m.b,{opacity:m.op,pane:'pdf'});if(m.on)ovl[m.id].addTo(map)}
async function importPDF(file){if(!file)return;toast('Membaca PDF...');try{const buf=await file.arrayBuffer(),raw=new TextDecoder('latin1').decode(new Uint8Array(buf));
const pdf=await pdfjsLib.getDocument({data:buf.slice(0)}).promise,pg=await pdf.getPage(1),vp=pg.getViewport({scale:2.5}),cv=document.createElement('canvas');
cv.width=vp.width;cv.height=vp.height;await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;
let b=null;const g=raw.match(/\/GPTS\s*\[([^\]]+)\]/);if(g){const v=g[1].trim().split(/\s+/).map(Number),la=v.filter((_,j)=>j%2===0),lo=v.filter((_,j)=>j%2);b=[[Math.min(...la),Math.min(...lo)],[Math.max(...la),Math.max(...lo)]]}
const B=map.getBounds(),m={id:Date.now(),name:file.name,img:cv.toDataURL('image/jpeg',.85),b:b||[[B.getSouth(),B.getWest()],[B.getNorth(),B.getEast()]],op:.85,on:true,geo:!!b};
MAPS.push(m);addOvl(m);await saveMaps();map.fitBounds(m.b);showMaps();if(b)toast('PDF georeferensi ditempel otomatis ✓');else calib(m.id)}catch(e){toast('Gagal membaca PDF: '+e.message)}}
function showMaps(){openP('My Maps (PDF)',`<label class="btn">📄 Import Peta PDF<input type="file" accept="application/pdf,.pdf" hidden onchange="importPDF(this.files[0])"></label>`+(MAPS.length?'':'<p>Belum ada peta. Import PDF dari file manager HP.</p>')+
MAPS.map(m=>`<div class="card"><input value="${esc(m.name)}" onchange="mp(${m.id}).name=this.value;saveMaps()"><div class="row"><input type="checkbox" ${m.on?'checked':''} onchange="tgM(${m.id},this.checked)" style="flex:0"> Opacity <input type="range" min="0" max="100" value="${m.op*100}" oninput="opM(${m.id},this.value)"></div>
<div class="row"><button onclick="map.fitBounds(mp(${m.id}).b)">🔍</button><button onclick="ovl[${m.id}].bringToFront()">⬆ Atas</button><button onclick="ovl[${m.id}].bringToBack()">⬇ Bawah</button><button onclick="calib(${m.id})">📐</button><button onclick="delMap(${m.id})">🗑</button></div>${m.geo?'':'<small>⚠ Belum terkalibrasi — tekan 📐</small>'}</div>`).join(''))}
function opM(id,v){mp(id).op=v/100;ovl[id].setOpacity(v/100);saveMaps()}
function tgM(id,on){mp(id).on=on;on?ovl[id].addTo(map):map.removeLayer(ovl[id]);saveMaps()}
function delMap(id){if(!confirm('Hapus peta ini?'))return;map.removeLayer(ovl[id]);MAPS=MAPS.filter(m=>m.id!=id);saveMaps();showMaps()}
let cal=null;function calib(id){cal={id,p:[]};closeP();toast('Kalibrasi: ketuk titik ke-1 yang koordinatnya diketahui di PDF')}
map.on('click',e=>{if(!cal)return;const m=mp(cal.id),[[s,w],[n,ea]]=m.b,fx=(e.latlng.lng-w)/(ea-w),fy=(n-e.latlng.lat)/(n-s);
const inp=prompt('Koordinat asli titik ini:\n"lat,lon" (mis. -2.51,115.42)\natau "E,N,Zona" (mis. 312500,9720000,50S)');if(!inp)return;
const a=inp.split(',').map(x=>x.trim()),ll=a.length>2?fromUTM(a[0],a[1],a[2]).reverse():[+a[0],+a[1]];cal.p.push({fx,fy,la:ll[0],lo:ll[1]});
if(cal.p.length<2)return toast('Ketuk titik ke-2 (sejauh mungkin dari titik 1, beda X dan Y)');
const[p,q]=cal.p;if(Math.abs(q.fx-p.fx)<.05||Math.abs(q.fy-p.fy)<.05){cal.p.pop();return toast('Titik terlalu dekat/sejajar. Pilih titik ke-2 lain.')}
const sx=(q.lo-p.lo)/(q.fx-p.fx),sy=(q.la-p.la)/(q.fy-p.fy),W=p.lo-p.fx*sx,N=p.la-p.fy*sy;m.b=[[N+sy,W],[N,W+sx]];m.geo=true;ovl[m.id].setBounds(m.b);saveMaps();cal=null;map.fitBounds(m.b);toast('PDF terkalibrasi ✓')});
/* ---------- Data Manager ---------- */
function dm(){openP('Data Manager',`<div class="row"><input id="q" placeholder="🔍 Cari nama/keterangan" oninput="dmT()"></div><div class="row"><select id="ft" onchange="dmT()"><option value="">Semua tipe</option><option>Point</option><option>Line</option><option>Polygon</option></select>
<select id="fl" onchange="dmT()"><option value="">Semua layer</option>${[...new Set(FC.map(f=>f.properties.layer))].map(l=>`<option>${esc(l)}</option>`).join('')}</select></div><div id="tb"></div>
<button class="btn alt" onclick="if(confirm('Hapus SEMUA data?')){FC=[];render();dmT()}">🗑 Hapus semua data</button>`);dmT()}
function dmT(){const q=$('#q').value.toLowerCase(),t=$('#ft').value,l=$('#fl').value,r=FC.filter(f=>(!t||f.properties.type===t)&&(!l||f.properties.layer===l)&&JSON.stringify(f.properties).toLowerCase().includes(q));
$('#tb').innerHTML=`<small>${r.length} dari ${FC.length} fitur${r.length>500?' (500 pertama ditampilkan)':''}</small><table><tr><th>Nama</th><th>Tipe</th><th>Layer</th><th></th></tr>${r.slice(0,500).map(f=>{const p=f.properties;
return`<tr><td>${esc(p.name)}</td><td>${p.type}</td><td>${esc(p.layer)}</td><td class="act"><button onclick="zm('${p.id}')">🔍</button><button onclick="ed('${p.id}')">✏️</button><button onclick="del('${p.id}')">🗑</button></td></tr>`}).join('')}</table>`}
function zm(id){map.fitBounds(L.geoJSON(fid(id)).getBounds(),{maxZoom:18});closeP()}
function ed(id){const p=fid(id).properties,n=prompt('Nama:',p.name);if(n===null)return;p.name=n;p.desc=prompt('Keterangan:',p.desc)??p.desc;p.layer=prompt('Layer:',p.layer)||p.layer;p.color=prompt('Warna (hex, mis. #ff0000):',p.color||'')||p.color;render();if($('#tb'))dmT()}
function del(id){FC=FC.filter(f=>f.properties.id!==id);render();dmT()}
/* ---------- Kalkulator koordinat ---------- */
let cPt=null;function calc(){openP('Kalkulator Koordinat',`<select id="cf"><option value="dd">DD: -2.512345, 115.423456</option><option value="dms">DMS: 2°30'44"S 115°25'24"E</option><option value="utm">UTM: 312500, 9720000, 50S</option><option value="mgrs">MGRS: 50MKB1250020000</option></select>
<input id="ci" placeholder="Masukkan koordinat"><button class="btn" onclick="calcGo()">Konversi</button><pre id="co" style="white-space:pre-wrap"></pre><button class="btn alt" onclick="if(cPt){addF(turf.point([cPt[1],cPt[0]],{name:prompt('Nama titik:','')||''}));render()}">➕ Simpan sebagai titik</button>`)}
function calcGo(){const v=$('#ci').value.trim(),f=$('#cf').value;let la,lo;try{if(f==='dd')[la,lo]=v.split(',').map(Number);
if(f==='utm'){const a=v.split(',');[lo,la]=fromUTM(a[0],a[1],a[2])}if(f==='mgrs')[lo,la]=proj4.mgrs.toPoint(v.replace(/\s/g,''));
if(f==='dms')[la,lo]=[...v.matchAll(/(\d+)[°\s]+(\d+)['\s]+([\d.]+)"?\s*([NSEW])/gi)].map(m=>(+m[1]+m[2]/60+m[3]/3600)*(/[SW]/i.test(m[4])?-1:1));
if(isNaN(la)||isNaN(lo))throw 0;const c=fmtAll(la,lo);cPt=[la,lo];$('#co').textContent=`DD   : ${c.dd}\nDMS  : ${c.dms}\nUTM  : ${c.utm}\nMGRS : ${c.mgrs}`;map.setView(cPt,16);L.popup().setLatLng(cPt).setContent(c.dd).openOn(map)}catch(e){$('#co').textContent='Format tidak dikenali. Cek contoh pada pilihan format.'}}
/* ---------- Export ---------- */
const wm=()=>licState().full?'':'TRIAL - JIM Survey Mapping';
function canExp(){const l=licState();if(l.full||l.trialLeft>0)return FC;alert('Trial habis. Hubungi JIM untuk Lisensi Full.\nExport dibatasi 10 titik.');return FC.slice(0,10)}
function exportP(){const b=(t,l)=>`<button class="btn" onclick="exp('${t}')">${l}</button>`;openP(`Export (${FC.length} fitur)`,b('dxf-utm','AutoCAD DXF — UTM')+b('dxf-ll','AutoCAD DXF — Lat/Lon')+b('kml','Google Earth KML')+b('kmz','Google Earth KMZ')+b('geojson','GeoJSON')+b('gpx','GPX')+b('csv','CSV')+b('xlsx','Excel Laporan')+b('pdf','Peta ke PDF (A4/A3)'))}
function rows(fs){return fs.map((f,i)=>{const p=f.properties,c=turf.centroid(f).geometry.coordinates,u=utm(c[1],c[0]);
return{No:i+1,Nama:p.name,Tipe:p.type,Layer:p.layer,Lat:+c[1].toFixed(7),Lon:+c[0].toFixed(7),'UTM E':+u.e.toFixed(2),'UTM N':+u.n.toFixed(2),Zona:u.z,MGRS:mgrs(c[1],c[0]),Keterangan:p.desc,'Tanggal Survey':p.date,Surveyor:p.surveyor}})}
function kml(fs){const kc=h=>{h=String(h||'#ff6b1a').replace('#','');return'ff'+h.slice(4,6)+h.slice(2,4)+h.slice(0,2)},co=a=>a.map(c=>c[0]+','+c[1]).join(' ');
const geo=g=>g.type==='Point'?`<Point><coordinates>${co([g.coordinates])}</coordinates></Point>`:g.type==='LineString'?`<LineString><coordinates>${co(g.coordinates)}</coordinates></LineString>`:
g.type==='Polygon'?`<Polygon><outerBoundaryIs><LinearRing><coordinates>${co(g.coordinates[0])}</coordinates></LinearRing></outerBoundaryIs></Polygon>`:`<MultiGeometry>${(g.geometries||g.coordinates.map(c=>({type:g.type.slice(5),coordinates:c}))).map(geo).join('')}</MultiGeometry>`;
return`<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>JIM Survey Mapping ${wm()}</name>${fs.map(f=>{const p=f.properties,c=kc(p.color);
return`<Placemark><name>${esc(p.name)}</name><description>${esc(p.desc)} | Layer: ${esc(p.layer)} | ${p.date||''} ${esc(p.surveyor||'')} ${wm()}</description><Style><IconStyle><color>${c}</color></IconStyle><LineStyle><color>${c}</color><width>3</width></LineStyle><PolyStyle><color>55${c.slice(2)}</color></PolyStyle></Style>${geo(f.geometry)}</Placemark>`}).join('')}</Document></kml>`}
function gpx(fs){let s='<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="JIM Survey Mapping" xmlns="http://www.topografix.com/GPX/1/1">';
fs.forEach(f=>{const g=f.geometry,n=esc(f.properties.name);if(g.type==='Point')s+=`<wpt lat="${g.coordinates[1]}" lon="${g.coordinates[0]}"><name>${n}</name><desc>${esc(f.properties.desc)}</desc></wpt>`;
else if(g.type==='LineString'||g.type==='Polygon')s+=`<trk><name>${n}</name><trkseg>${(g.type==='Polygon'?g.coordinates[0]:g.coordinates).map(c=>`<trkpt lat="${c[1]}" lon="${c[0]}"/>`).join('')}</trkseg></trk>`});return s+'</gpx>'}
function dxfOut(fs,zone){const o=['0','SECTION','2','ENTITIES'],P=c=>zone?proj4('WGS84',utmDef(parseInt(zone),!/n$/i.test(zone)),c):c,ly=s=>String(s||'0').replace(/[^\w-]/g,'_').slice(0,31),th=zone?2:0.00002;
fs.forEach(f=>{const g=f.geometry,l=ly(f.properties.layer);(g.type.startsWith('Multi')?g.coordinates.map(c=>({type:g.type.slice(5),coordinates:c})):[g]).forEach(q=>{
if(q.type==='Point'){const[x,y]=P(q.coordinates);o.push('0','POINT','8',l,'10',x,'20',y,'30',0);if(f.properties.name)o.push('0','TEXT','8',l,'10',x+th,'20',y,'30',0,'40',th,'1',f.properties.name)}
else{const r=q.type==='Polygon'?q.coordinates[0]:q.coordinates;o.push('0','POLYLINE','8',l,'66',1,'70',q.type==='Polygon'?1:0);r.forEach(c=>{const[x,y]=P(c);o.push('0','VERTEX','8',l,'10',x,'20',y,'30',0)});o.push('0','SEQEND','8',l)}})});
if(wm()&&fs[0]){const[x,y]=P(turf.centroid(fs[0]).geometry.coordinates);o.push('0','TEXT','8','WATERMARK','10',x,'20',y,'40',th*5,'1',wm())}o.push('0','ENDSEC','0','EOF');return o.join('\n')}
async function exp(t){const fs=canExp();if(!fs.length)return toast('Belum ada data untuk diexport');const sv=(c,n)=>saveAs(c instanceof Blob?c:new Blob([c],{type:'text/plain;charset=utf-8'}),'JIM_'+n);
if(t==='geojson')sv(JSON.stringify({type:'FeatureCollection',name:wm(),features:fs}),'data.geojson');if(t==='kml')sv(kml(fs),'data.kml');
if(t==='kmz'){const z=new JSZip();z.file('doc.kml',kml(fs));sv(await z.generateAsync({type:'blob'}),'data.kmz')}if(t==='gpx')sv(gpx(fs),'data.gpx');
if(t==='csv')sv((wm()?wm()+'\n':'')+XLSX.utils.sheet_to_csv(XLSX.utils.json_to_sheet(rows(fs))),'data.csv');
if(t==='xlsx'){const ws=XLSX.utils.aoa_to_sheet([['LAPORAN SURVEY — JIM Survey Mapping '+wm()]]);XLSX.utils.sheet_add_json(ws,rows(fs),{origin:'A3'});const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Laporan');XLSX.writeFile(wb,'JIM_Laporan_Survey.xlsx')}
if(t==='dxf-utm'){const z=prompt('Zona UTM untuk DXF (mis. 50S):',utm(map.getCenter().lat,map.getCenter().lng).z);if(z)sv(dxfOut(fs,z),`data_UTM${z}.dxf`)}
if(t==='dxf-ll')sv(dxfOut(fs),'data_LatLon.dxf');
if(t==='pdf'){const p=(prompt('Ukuran kertas: A4 atau A3','A4')||'A4').toUpperCase();$('#pg').textContent=`@page{size:${p==='A3'?'A3':'A4'} landscape;margin:8mm}`;closeP();setTimeout(()=>{map.invalidateSize();print()},300);toast('Pilih "Simpan sebagai PDF" di dialog cetak')}}
/* ---------- Pengaturan & tema ---------- */
function setS(k,v){S[k]=v;DB.set('S',S);apply();render()}
function apply(){document.documentElement.dataset.theme=S.theme;sc.getContainer().style.display=S.scale?'':'none';cp.getContainer().style.display=S.compass?'':'none'}
async function upImg(k,f){if(!f)return;const r=new FileReader();r.onload=async()=>{await DB.set('img_'+k,r.result);applyImgs();toast('Gambar tema disimpan')};r.readAsDataURL(f)}
async function applyImgs(){for(const[k,s]of[['hdr','header'],['menu','#panel'],['splash','#licScr']]){const v=await DB.get('img_'+k);$(s).style.backgroundImage=v?`url(${v})`:''}}
async function resetTheme(){for(const k of['hdr','menu','splash'])await DB.set('img_'+k,null);setS('theme','dark');applyImgs();settings()}
function settings(){const sel=(k,o)=>`<select onchange="setS('${k}',this.value)">${o.map(([v,l])=>`<option value="${v}" ${S[k]==v?'selected':''}>${l}</option>`).join('')}</select>`,
tg=(k,l)=>`<label class="row" style="justify-content:flex-start"><input type="checkbox" ${S[k]?'checked':''} onchange="setS('${k}',this.checked)" style="flex:0"> ${l}</label>`,
up=(k,l)=>`<label class="btn alt">🖼 ${l}<input type="file" accept="image/*" hidden onchange="upImg('${k}',this.files[0])"></label>`,Z=[];for(let z=46;z<=54;z++)Z.push([z+'N','Zona '+z+'N'],[z+'S','Zona '+z+'S']);
openP('Pengaturan',`<b>Tema</b>${sel('theme',[['light','Light (Terang)'],['dark','Dark (Gelap)'],['forest','Forest Green'],['ocean','Ocean Blue'],['desert','Desert Sand'],['midnight','Midnight Black'],['contrast','High Contrast']])}
${up('hdr','Background Header')}${up('menu','Background Menu')}${up('splash','Background Loading')}<button class="btn alt" onclick="resetTheme()">↺ Reset Tema</button>
<b>Nama Surveyor</b><input value="${esc(S.surveyor)}" onchange="setS('surveyor',this.value)">
<b>Unit</b>${sel('unit',[['m','Meter'],['ft','Feet']])}<b>Format koordinat utama</b>${sel('fmt',[['DD','DD'],['DMS','DMS'],['UTM','UTM'],['MGRS','MGRS']])}
<b>Datum</b>${sel('datum',[['WGS84','WGS84'],['DGN95','DGN95 (setara WGS84, selisih < 1 m)']])}<b>Zona UTM</b>${sel('zone',[['auto','Auto'],...Z])}
<b>Akurasi GPS</b>${sel('gps',[['high','High'],['balanced','Balanced'],['saver','Battery Saver']])}<b>Ikon titik</b>${sel('icon',[['pin','Pin'],['circle','Circle'],['square','Square'],['triangle','Triangle']])}
${tg('labels','Tampilkan label nama titik')}${tg('scale','Tampilkan skala bar')}${tg('compass','Tampilkan kompas')}`)}
function openP(t,h){$('#pt').textContent=t;$('#pc').innerHTML=h;$('#panel').classList.remove('hidden')}
function closeP(){$('#panel').classList.add('hidden')}
/* ---------- Lisensi ---------- */
const KEYS={'JIM-PRO-2026-UNLIMITED':'Pro Unlimited','JIM-TEAM-2026-5USER':'Team 5 User','JIM-SURVEY-2026-1YEAR':'Survey 1 Tahun'};
function licState(){const k=localStorage.jimKey,t=+localStorage.jimTrial||0,owner=localStorage.jimOwner||'-';
if(KEYS[k]){const exp=k.includes('1YEAR')?+localStorage.jimAct+365*864e5:0;if(!exp||Date.now()<exp)return{full:true,name:KEYS[k],exp,owner}}
return{full:false,trial:!!t,trialLeft:t?Math.ceil((t+7*864e5-Date.now())/864e5):0,owner}}
function showLic(){closeP();$('#licScr').classList.remove('hidden');$('#trialBtn').textContent=localStorage.jimTrial?'Lanjut tanpa lisensi':'Mulai Trial 7 Hari'}
function activate(){const k=$('#lk').value.trim().toUpperCase();if(!KEYS[k])return $('#lm').textContent='Kode lisensi tidak valid. Hubungi JIM untuk Lisensi Full.';
localStorage.jimKey=k;localStorage.jimOwner=$('#lo').value||'-';localStorage.jimAct=Date.now();doneLic();toast('Lisensi '+KEYS[k]+' aktif ✓')}
function startTrial(){if(!localStorage.jimTrial){localStorage.jimTrial=Date.now();localStorage.jimOwner=$('#lo').value||'-'}doneLic()}
function doneLic(){$('#licScr').classList.add('hidden');const l=licState();$('#lic').textContent=l.full?'FULL':l.trialLeft>0?'TRIAL '+l.trialLeft+' hari':'TRIAL HABIS';document.body.classList.toggle('trial',!l.full)}
function about(){const l=licState();openP('Tentang & Lisensi',`<div class="logo">JIM</div><p style="text-align:center"><b>JIM Survey Mapping v1.0</b><br>Survey &amp; Pemetaan Lapangan</p>
<div class="card">Status: <b>${l.full?'Full License — '+l.name:l.trialLeft>0?'Trial ('+l.trialLeft+' hari lagi)':'Trial habis'}</b><br>Pemilik: ${esc(l.owner)}<br>Masa berlaku: ${l.full?(l.exp?new Date(l.exp).toLocaleDateString('id'):'Selamanya'):'-'}<br>Data tersimpan: ${FC.length} fitur, ${MAPS.length} peta PDF</div>
<button class="btn" onclick="showLic()">🔑 Masukkan / Ganti Lisensi</button>`)}
/* ---------- Start ---------- */
(async()=>{await DB.open();Object.assign(S,await DB.get('S')||{});FC=await DB.get('fc')||[];MAPS=await DB.get('maps')||[];MAPS.forEach(addOvl);
apply();render();applyImgs();const l=licState();if(!l.full&&!localStorage.jimTrial)showLic();else doneLic();
if('serviceWorker'in navigator)navigator.serviceWorker.register('service-worker.js').catch(()=>{})})();
