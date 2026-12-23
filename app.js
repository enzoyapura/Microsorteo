const DEF=[[25,43],[3,8],[0,13,16,32,34],[1,18,23,24,31],[12,15,30,36,38],[4,6,19,20,22]];
const $=id=>document.getElementById(id), f=n=>String(n).padStart(2,'0'), fmt=a=>a.map(f).join(' ');
let hist=BASE, grupos=DEF, sets=[], swaps=[];
try{const s=JSON.parse(localStorage.getItem('ms'));if(s){hist=s.hist;grupos=s.grupos}}catch(e){}
function guardar(){try{localStorage.setItem('ms',JSON.stringify({hist,grupos}))}catch(e){alert('No se pudo guardar en este navegador')}}
const leer=t=>(t.match(/\d+/g)||[]).map(Number);
const valido=a=>a.every(n=>Number.isInteger(n)&&n>=0&&n<=45)&&new Set(a).size===a.length;

// Estadística histórica: [fechas con al menos un combo ganador, combos ganadores totales]
function evaluar(g){let d=0,t=0;for(const s of sets){let p=1;for(const x of g){let c=0;for(const n of x)if(s.has(n))c++;p*=c;if(!p)break}if(p)d++;t+=p}return[d,t]}
const valor=g=>{const[d,t]=evaluar(g);return d+t/1e5};
function aciertos(c){const r=[0,0,0];for(const s of sets){const k=c.filter(n=>s.has(n)).length;if(k>=4)r[6-k]++}return r}

function azar(n){const u=new Uint32Array(1),lim=4294967296-4294967296%n;do crypto.getRandomValues(u);while(u[0]>=lim);return u[0]%n}
function sortear(){
  const max=grupos.reduce((p,g)=>p*g.length,1), n=Math.max(3,Math.min(+$('cant').value||20,500,max)), vistos=new Map();
  while(vistos.size<n){const c=grupos.map(g=>g[azar(g.length)]).sort((a,b)=>a-b);vistos.set(fmt(c),c)}
  const l=[...vistos.values()].map(c=>({c,a:aciertos(c)})).sort((x,y)=>y.a[0]-x.a[0]||y.a[1]-x.a[1]||y.a[2]-x.a[2]);
  $('top').innerHTML=l.slice(0,3).map((x,i)=>`<p>${['🥇','🥈','🥉'][i]} <b class="n">${fmt(x.c)}</b><br><small>6 aciertos: ${x.a[0]} fechas · 5: ${x.a[1]} · 4: ${x.a[2]}</small></p>`).join('');
  $('todas').innerHTML=l.map(x=>fmt(x.c)).join('<br>');
}
function pintar(){
  sets=hist.map(r=>new Set([...r[1],...r[2],...r[3]]));
  $('grupos').innerHTML=grupos.map((g,i)=>`<label>G${i+1}<input id="g${i}" value="${fmt(g)}"></label>`).join('');
  const[d,t]=evaluar(grupos);
  $('stats').textContent=`${hist.length} fechas cargadas. Con estos grupos: ${d} fechas ganadas, ${t} combos ganadores, ${grupos.reduce((p,g)=>p*g.length,1)} combinaciones posibles.`;
  $('prop').innerHTML='';$('top').innerHTML='';$('todas').innerHTML='';
}
$('sortear').onclick=sortear;
$('guardarG').onclick=()=>{
  const g=[0,1,2,3,4,5].map(i=>leer($('g'+i).value));
  if(g.some(x=>!x.length)||!valido(g.flat()))return alert('Usá números de 00 a 45, sin repetir entre grupos');
  grupos=g;guardar();pintar()};
$('cargar').onclick=()=>{
  const fecha=$('fecha').value,m=[0,1,2].map(i=>leer($('m'+i).value));
  if(!fecha||m.some(x=>x.length!==6||!valido(x)))return alert('Completá la fecha y 6 números distintos (00 a 45) en cada micro');
  if(hist.some(r=>r[0]===fecha)&&!confirm('Esa fecha ya existe. ¿Reemplazar?'))return;
  hist=[[fecha,...m],...hist.filter(r=>r[0]!==fecha)].sort((a,b)=>b[0].localeCompare(a[0]));
  guardar();pintar();[0,1,2].forEach(i=>$('m'+i).value='');alert('Fecha guardada. Podés tocar "Buscar cambios".')};

// Intercambia dos números entre grupos (o con uno que está afuera)
function cambiar(g,[a,b]){return g.map(x=>x.map(n=>n===a?b:n===b?a:n))}
function texto([a,b]){const i=grupos.findIndex(x=>x.includes(a)),j=grupos.findIndex(x=>x.includes(b));
  return j<0?`G${i+1}: sale ${f(a)}, entra ${f(b)}`:`${f(a)} (G${i+1}) se cambia con ${f(b)} (G${j+1})`}
$('proponer').onclick=()=>{
  let g=grupos;swaps=[];const usados=new Set();
  for(let k=0;k<5;k++){
    let best=valor(g),m=null;
    for(const a of g.flat())for(let b=0;b<46;b++){
      if(usados.has(a)||usados.has(b)||g.some(x=>x.includes(a)&&x.includes(b)))continue;
      const v=valor(cambiar(g,[a,b]));if(v>best){best=v;m=[a,b]}}
    if(!m)break;
    swaps.push({s:m,t:''});const antes=grupos;grupos=g;swaps[k].t=texto(m);grupos=antes;
    g=cambiar(g,m);m.forEach(n=>usados.add(n))}
  if(!swaps.length){$('prop').textContent='No encontré cambios que mejoren el historial.';return}
  $('prop').innerHTML='<p><b>Medida sugerida:</b> tildá los cambios que quieras.</p>'+swaps.map((x,i)=>`<label class="c"><input type="checkbox" id="s${i}" checked> ${x.t}</label>`).join('')+'<p id="res"></p><button id="aplicar">Aplicar tildados</button>';
  const elegidos=()=>swaps.reduce((h,x,i)=>$('s'+i).checked?cambiar(h,x.s):h,grupos);
  const res=()=>{const x=evaluar(grupos),y=evaluar(elegidos());$("res").textContent=`Sobre el pasado: fechas ganadas ${x[0]} → ${y[0]}, combos ganadores ${x[1]} → ${y[1]}`};
  swaps.forEach((x,i)=>$('s'+i).onchange=res);res();
  $('aplicar').onclick=()=>{grupos=elegidos().map(x=>x.sort((a,b)=>a-b));guardar();pintar()}};
$('exportar').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({hist,grupos})],{type:'application/json'}));a.download='microsorteos.json';a.click()};
$('importar').onchange=async e=>{try{
  const s=JSON.parse(await e.target.files[0].text());
  const ok=s.grupos.length===6&&valido(s.grupos.flat())&&s.hist.every(r=>/^\d{4}-\d\d-\d\d$/.test(r[0])&&r.slice(1).length===3&&r.slice(1).every(m=>m.length===6&&valido(m)));
  if(!ok)throw 0;hist=s.hist;grupos=s.grupos;guardar();pintar()}catch(x){alert('Archivo no válido')}};
pintar();
