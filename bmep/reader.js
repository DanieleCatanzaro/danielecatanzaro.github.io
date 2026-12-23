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
if($('origin') && Object.hasOwn(chaptersByAnchor,oldTopic)){
 const target=chaptersByAnchor[oldTopic];
 const moved={applications:'#topic-applications',statistics:'problem.html#topic-statistics',entropy:'interpretations.html#topic-entropy'};
 location.replace(moved[target]||target+'.html');
}
const menu=$('chapters');
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}});
document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false});
render();

// Illustrations for Distance Methods Revisited.
pick('compression','Two alignments · four sites',['Singletons','Splits and a constant site'],k=>{
 const rows=k?['AAAA','AGGA','GAGA','GGAA']:['GAAA','AGAA','AAGA','AAAG'];
 return table(['Taxon','Sites',...tax],rows.map((r,i)=>[tax[i],'<code>'+r+'</code>',...rows.map(s=>[...s].filter((x,j)=>x!==r[j]).length)]))+out('All six mismatch fractions are ½');
});
slider('fourpoint','Central length x · terminal lengths 1',0,40,12,n=>{
 const x=n/10;
 return tree(0,{},'ABCD',n>0)+out('x = '+x.toFixed(1)+' · S₁ = 4 · S₂ = S₃ = '+(4+2*x).toFixed(1)+'<br>'+(n?'AB | CD · internal length = '+x.toFixed(1):'Unresolved · the central branch contracts'));
});
slider('logdet','Second segment · normalized determinant',1,1000,500,n=>{
 const x=n/1000;
 return table(['Segment','Ratio r','−ln r'],[['i to v','0.800',f(-Math.log(.8))],['v to j',x.toFixed(3),f(-Math.log(x))],['i to j',f(.8*x),f(-Math.log(.8*x))]])+out('Sum of segment lengths = '+f(-Math.log(.8)-Math.log(x)));
});
slider('fit','Change d̂ AB relative to the decision boundary',-450,75,-300,n=>{
 const c=2*D[0][2], b=c+.05, a=c+n/1000;
 const decision=n<0?'AB | CD wins':n>0?'AD | BC wins':'Tie between AB | CD and AD | BC';
 return table(['Pair sum','Observed value'],[['AB + CD',f(a)],['AC + BD',f(b)],['AD + BC',f(c)]])+out('d̂ AB = '+f(a-D[0][1])+' · '+decision+'<br>Boundary at d̂ AB = '+f(c-D[0][1]));
});
slider('branches','Add c to every off-diagonal entry',0,100,30,n=>{
 const c=n/100,a=D[0][1]/2,x=D[0][2]-2*a;
 return table(['Length','Original','Shifted'],[['Each terminal',f(a),f(a+c/2)],['Internal',f(x),f(x)],['Total',f(L(0)),f(L(0)+2*c)]])+out('c = '+c.toFixed(2)+' · score increases by '+f(2*c));
});
function balance(d){
 const A=d.map((r,i)=>r.map((v,j)=>i===j?0:2**(-v)));
 const pi=tax.map(()=>1);
 for(let k=0;k<500;k++){
   const sums=A.map((row,i)=>sum(row.map((v,j)=>pi[i]*v*pi[j])));
   if(Math.max(...sums.map(x=>Math.abs(x-1)))<1e-13)break;
   sums.forEach((v,i)=>{pi[i]/=Math.sqrt(v)});
 }
 const q=A.map((r,i)=>r.map((v,j)=>pi[i]*v*pi[j]));
 const K=sum(pi.map(Math.log2));
 const log=orders.map((_,t)=>sum(tax.map((_,i)=>each(i,(a,b)=>g(t,a,b)*Math.log2(q[a][b])))));
 return {q,K,log,rows:A.map(r=>r.map(v=>v/sum(r)))};
}
slider('scaling','Increase d̂ AB by the amount shown',0,200,75,n=>{
 const d=D.map(r=>r.slice());d[0][1]=d[1][0]+=n/100;
 const {q,rows}=balance(d);
 return table(['Weights','A → C','C → A'],[['By row',f(rows[0][2]),f(rows[2][0])],['Symmetric',f(q[0][2]),f(q[2][0])]])+out('Increase = '+(n/100).toFixed(2)+' · each scaled row sums to 1');
});
if($('products')){
 const {K,log}=balance(D);
 $('products').innerHTML='<figcaption>Original quartet · all candidates</figcaption>'+table(['Split','Product','−½ log₂ W + K','L(T)'],names.map((x,t)=>[x,(2**log[t]).toFixed(6),f(K-log[t]/2),f(L(t))]))+out('K = '+f(K)+' · AB | CD maximizes the product');
}


pick('cutmass','Pairs that cross the selected branch',['Terminal at A','Internal'],i=>
 tree(0,{},i?'':'A',!!i)+
 (i?out('AC, AD, BC, BD · ¼ + ¼ + ¼ + ¼ = 1'):out('AB, AC, AD · ½ + ¼ + ¼ = 1')),1);
pick('six','Entropy in bits · six leaves',['Three cherries','Caterpillar'],i=>
 table(['Starting leaves','Word lengths','Bits per leaf'],i?
 [['Four end leaves','1, 2, 3, 4, 4','1.875'],['Two inner leaves','2, 2, 2, 3, 3','2.25']]:
 [['All six leaves','1, 3, 3, 3, 3','2']])+out(i?'4 × 1.875 + 2 × 2.25 = 12 bits':'6 × 2 = 12 bits'));
pick('weights','Reference distribution · choose a starting leaf',tax,i=>
 table(['Leaf','Distance','Weight','Probability'],tax.flatMap((x,j)=>i===j?[]:[[x,D[i][j].toFixed(3),(2**(-D[i][j])).toFixed(3),delta(i,j).toFixed(3)]]))+out('Row sum before normalization · '+f(Z[i])));
if($('rays')){
 const el=$('rays');
 el.innerHTML='<figcaption>Three quartet cones projected onto the (u, v) plane</figcaption><div class="controls">'+names.map(x=>'<button>'+x+'</button>').join('')+'</div><svg viewBox="0 0 320 260" role="img" aria-label="Rays from the unresolved star to the three splits"></svg><label>Internal branch length x<input type="range" min="0" max="100" value="65"></label><output></output>';
 const bs=[...el.querySelectorAll('button')],input=el.querySelector('input');
 let t=0;
 function plot(){
  const x=input.value/100,uv=[[2*x,2*x],[-2*x,0],[0,-2*x]][t];
  bs.forEach((b,j)=>b.setAttribute('aria-pressed',j===t));
  el.querySelector('svg').innerHTML='<path d="M12 130H308M160 12V248" stroke="var(--line)" fill="none"/><text x="305" y="122">u</text><text x="148" y="18">v</text>'+
   [[260,30,260,20],[60,130,58,116],[160,230,160,250]].map(([a,b,c,d],j)=>{
    const col=x&&j===t?'var(--c)':'var(--muted)';
    return '<path d="M160 130L'+a+' '+b+'" stroke="'+col+'" stroke-width="'+(x&&j===t?3:1.5)+'"/><text x="'+c+'" y="'+d+'" style="fill:'+col+'">'+names[j]+'</text>'
   }).join('')+'<circle cx="160" cy="130" r="4" fill="var(--fg)"/><circle cx="'+(160+50*uv[0])+'" cy="'+(130-50*uv[1])+'" r="6" fill="var(--c)" stroke="var(--panel)"/>';
  el.querySelector('output').textContent='x = '+x.toFixed(2)+' · '+(x?'(u, v) = ('+uv.map(z=>z.toFixed(2)).join(', ')+')':'Unresolved star');
 }
 bs.forEach((b,j)=>b.onclick=()=>{t=j;plot()});input.oninput=plot;plot();
}

// Public counts cover the guide contents and the current chapters only.
async function showGuideViews() {
  const panel = document.getElementById('guide-views');
  const tracker = document.querySelector('script[data-goatcounter]');
  if (!panel || !tracker) return;
  const paths = [...new Set(Array.from(document.querySelectorAll('#chapters a'), a => a.pathname))];
  const here = location.pathname.replace(/\/index\.html$/, '/');
  if (!paths.includes(here)) return;

  async function views(path) {
    const url = new URL('/counter/' + encodeURIComponent(path) + '.json', tracker.dataset.goatcounter);
    const response = await fetch(url, {credentials: 'omit', referrerPolicy: 'no-referrer'});
    if (response.status === 404) {
      if (path === '/bmep/') return views('/bmep');
      return null;
    }
    if (!response.ok) throw new Error('Public counters unavailable');
    const raw = String((await response.json()).count);
    const digits = raw.replace(/[\s,.'’]/g, '');
    if (!/^\d+$/.test(digits)) throw new Error('Invalid counter');
    return Number(digits);
  }

  const first = await views(here);
  const format = n => n.toLocaleString('en-US');
  if (first !== null) {
    panel.querySelector('[data-page]').textContent = format(first);
    panel.querySelector('[data-page]').parentElement.hidden = false;
    panel.hidden = false;
  }
  const others = await Promise.all(paths.filter(path => path !== here).map(views));
  if (first === null && others.every(n => n === null)) return;
  const total = others.reduce((sum, n) => sum + (n ?? 0), first ?? 0);
  panel.querySelector('[data-guide]').textContent = format(total);
  panel.querySelector('[data-guide]').parentElement.hidden = false;
  panel.hidden = false;
}
showGuideViews().catch(() => { /* Keep unavailable counts hidden. */ });
