const tax=[...'ABCD'], orders=['ABCD','ACBD','ADBC'], names=['AB | CD','AC | BD','AD | BC'], pairs=['AB','AC','AD','BC','BD','CD'];
const seq=tax.map((x,i)=>[...'ACGTACGTACGTACGTACGTACGT'].map((b,j)=> (j===4+4*i||i>1&&j<4)?'GTAC'['ACGT'.indexOf(b)]:b));
const mism=(i,j)=>seq[i].filter((b,k)=>seq[j][k]!==b).length;
const jc=p=>-.75*Math.log1p(-4*p/3), D=tax.map((_,i)=>tax.map((_,j)=>jc(mism(i,j)/24)));
const sum=a=>a.reduce((x,y)=>x+y,0), f=x=>x.toFixed(5), ix=x=>tax.indexOf(x), g=(t,i,j)=>i===j?0:(orders[t].indexOf(tax[i])>>1)===(orders[t].indexOf(tax[j])>>1)?.5:.25;
const Z=D.map(row=>sum(row.map(d=>2**(-d)))-1), Q=(6-sum(Z.map(Math.log2)))/2;
const delta=(i,j)=>i===j?0:2**(-D[i][j])/Z[i],each=(i,fn)=>sum(tax.map((_,j)=>i===j?0:fn(i,j)));
const L=t=>sum(tax.map((_,i)=>each(i,(a,b)=>g(t,a,b)*D[a][b])))/2;
const KL=t=>sum(tax.map((_,i)=>each(i,(a,b)=>g(t,a,b)*Math.log2(g(t,a,b)/delta(a,b)))));
const tours=t=>{let [a,b,c,d]=orders[t];return [a+b+c+d,a+b+d+c,a+c+d+b,a+d+c+b]};
const cost=s=>sum([...s].map((x,i)=>D[ix(x)][ix(s[(i+1)%4])]));
const gc=(a,b)=>(a*Math.log(a/b)-a+b)/Math.LN2;
const $=id=>document.getElementById(id);
const table=(heads,rows)=>'<table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
function tree(t,labels={},active='ABCD',middle=true,states=false){
 let xs=[90,90,330,330],ys=[28,152,28,152];
 let line=(x,y,u,v,on)=>'<path d="M'+x+' '+y+' L'+u+' '+v+'" stroke="var(--'+(on?'a':'line')+')" stroke-width="3"/>';
 let txt=(x,y,v)=>'<text x="'+x+'" y="'+(y+6)+'">'+v+'</text>';
 let dot=(x,y,on,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="var(--bg)" stroke="var(--'+(on?'a':'line')+')" stroke-width="2"/>';
 let s=line(155,90,265,90,middle);
 [...orders[t]].forEach((a,i)=>{let x=xs[i],y=ys[i],on=active.includes(a);s+=line(x,y,i<2?155:265,90,on)+dot(x,y,on,19)+txt(x,y,a)+txt(i<2?40:380,y,labels[a]||'')});
 if(states){
   const state=(x,v)=>'<circle cx="'+x+'" cy="90" r="15" fill="var(--wash)" stroke="var(--muted)"/>'+txt(x,90,v);
   const change=(x,y)=>'<path d="M'+(x-6)+' '+(y+6)+' l12 -12 M'+(x-1)+' '+(y+8)+' l12 -12" stroke="var(--b)" stroke-width="3"/>';
   s+=state(155,'A')+state(265,t?'A':'G');
   if(t) {
     [...orders[t]].forEach((a,i)=>{if('CD'.includes(a)){
       const x=i<2?122:298,y=i%2?121:59;
       s+='<g transform="rotate('+(i===1||i===2?90:0)+' '+x+' '+y+')">'+change(x,y)+'</g>';
     }});
   }else s+=change(210,90);
 }
 return '<svg viewBox="0 0 420 180" role="img" aria-label="Split '+names[t]+'">'+s+(states?'':dot(155,90,true,6)+dot(265,90,true,6))+'</svg>'
}
function pick(id,title,arr,draw,initial=0){
 let el=$(id);if(!el)return;
 el.innerHTML='<figcaption>'+title+'</figcaption><div class="controls">'+arr.map(x=>'<button>'+x+'</button>').join('')+'</div><div aria-live="polite"></div>';
 let bs=[...el.querySelectorAll('button')];function set(i){bs.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));el.lastElementChild.innerHTML=draw(i)}
 bs.forEach((b,i)=>b.onclick=()=>set(i));set(initial);return set
}
const out=x=>'<output>'+x+'</output>';
function slider(id,label,min,max,start,draw){
 let el=$(id);if(!el)return;
 el.innerHTML='<figcaption>'+label+'</figcaption><input aria-label="'+label+'" type="range" min="'+min+'" max="'+max+'" value="'+start+'"><output></output>';
 let r=el.querySelector('input');r.oninput=()=>el.lastElementChild.innerHTML=draw(+r.value);r.oninput()
}
function render(){
 for(let id of ['origin','criteria'])pick(id,'One site · three possible splits',names,t=>tree(t,{A:'A',B:'A',C:'G',D:'G'},'ABCD',true,true)+out(t?'At least two substitutions':'One substitution suffices')+'<p>Outer circles identify taxa. The adjacent letters are observed nucleotides. The two inner circles show one possible assignment of ancestral states. Paired strokes mark substitutions.</p>');
 pick('diversity','Species in the reserve',['A and B','A and C'],i=>tree(0,{},i?'AC':'AB',!!i)+out(i?'1 + 4 + 1 = 6 units':'1 + 1 = 2 units'));
 let set=pick('dna','Compare two aligned sequences',pairs,k=>{
 let [i,j]=[...pairs[k]].map(ix),n=mism(i,j);
 return '<div class="dna">'+[i,j].map(a=>tax[a]+'  '+seq[a].map((x,z)=>seq[i][z]===seq[j][z]?x:'<mark>'+x+'</mark>').join('')).join('<br>')+'</div>'+out(n+' / 24 sites differ · p = '+f(n/24)+'<br>Jukes–Cantor distance = '+f(D[i][j]))},1);
 if($('matrix')){
 $('matrix').innerHTML='<figcaption>Jukes–Cantor · substitutions per site</figcaption>'+table(['',...tax],D.map((row,i)=>[tax[i],...row.map((d,j)=>i===j?'0':'<button data-k="'+pairs.indexOf([tax[i],tax[j]].sort().join(''))+'">'+d.toFixed(4)+'</button>')]));
 $('matrix').querySelectorAll('button').forEach(b=>b.onclick=()=>{set(+b.dataset.k);$('dna').scrollIntoView()})
 }
 slider('saturation','Differences in 24 sites',0,24,6,n=>n+' / 24 · '+(n>=18?'No finite estimate':'d̂ = '+f(jc(n/24))));
 slider('averages','Taxa in the second lineage',1,12,3,n=>n+' taxa · ordinary mean '+f((.12+n*.04)/(1+n))+'<br>Balanced mean ½ × (0.12 + 0.04) = 0.08');
 for(let id of ['walk','codes'])pick(id,'Choose a starting leaf',tax,i=>{
 let ds=tax.filter(x=>ix(x)!==i).sort((a,b)=>g(0,i,ix(b))-g(0,i,ix(a)));
 let word=id==='codes'?['0','10','11']:['½','¼','¼'];
 return tree(0,Object.fromEntries(ds.map((x,j)=>[x,word[j]])))+out('From '+tax[i]+' · '+ds.map((x,j)=>x+' = '+word[j]).join(' · '))});
 if($('scores'))$('scores').innerHTML='<figcaption>All three candidates</figcaption>'+table(['Split','L(T)','Gap'],names.map((x,i)=>[x,f(L(i)),f(L(i)-L(0))]));
 slider('radius','Distance error ε · internal length x = 0.10',0,100,30,n=>'ε = '+(n/1000).toFixed(3)+' · worst pair-sum gap = '+((200-4*n)/1000).toFixed(3)+'<br>'+(n<50?'Guaranteed recovery':n===50?'A tie is possible':'The preferred split can change'));
 pick('tours','Compatible circular orders',names,t=>table(['Order','Tour length'],tours(t).map(s=>[[...s,'A'].join(' → '),f(cost(s))]))+out('Half the mean = '+f(sum(tours(t).map(cost))/8)));
 pick('kl','The same data, three families of codes',names,t=>table(['From A','γ','δ'],tax.slice(1).map((x,j)=>[x,f(g(t,0,j+1)),f(delta(0,j+1))]))+out('All rows · ½ Σ KL = '+f(KL(t)/2)+'<br>Q = '+f(Q)+' · L(T) = '+f(L(t))));
 slider('asymmetry','Proposed mass q on one destination',1,999,500,n=>{
 let q=n/1000,p=.1;
 return 'Reference p = 0.100 · q = '+q.toFixed(3)+table(['Bits','One coordinate','Both coordinates'],[['q ‖ p',f(gc(q,p)),f(gc(q,p)+gc(1-q,1-p))],['p ‖ q',f(gc(p,q)),f(gc(p,q)+gc(1-p,1-q))]])+'<p>The second destination receives the remaining mass. This continuous example illustrates KL direction only.</p>'
 })
}

// Preserve links to topics that moved out of the original single-page edition.
const chaptersByAnchor={definition:'problem',history:'history',applications:'applications',statistics:'statistics',readings:'interpretations',entropy:'entropy',likelihood:'likelihood',quartet:'problem',lab:'problem'};
const oldTopic=location.hash.slice(1);
if($('origin') && Object.hasOwn(chaptersByAnchor,oldTopic)) location.replace(chaptersByAnchor[oldTopic]+'.html');
const menu=$('chapters');
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}});
document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false});
try{document.documentElement.classList.toggle('light',localStorage.getItem('bmep-light')==='yes')}catch{}
$('theme').onclick=()=>{
 const light=document.documentElement.classList.toggle('light');
 try{localStorage.setItem('bmep-light',light?'yes':'no')}catch{}
};
render();
