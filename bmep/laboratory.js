"use strict";
const byId = id => document.getElementById(id);
const indices = n => Array.from({length:n}, (_,i)=>i);
const sum = a => a.reduce((x,y)=>x+y,0);

function matrixView(target, rows, labels, highlight=-1) {
  const table=document.createElement("table");
  table.className="matrix";
  const tr=table.createTHead().insertRow();
  for(const name of ["",...labels]){
    const th=document.createElement("th");
    th.textContent=name; tr.append(th);
  }
  const body=table.createTBody();
  rows.forEach((row,i)=>{
    const line=body.insertRow(),th=document.createElement("th");
    th.textContent=labels[i];line.append(th);
    if(i===highlight)line.className="source";
    row.forEach((v,j)=>{
      const td=line.insertCell();td.textContent=v;
      if(i===j)td.className="diag";
    });
  });
  byId(target).replaceChildren(table);
}

// Equation (44), represented by its six constant off-diagonal blocks.
function checkCounterexample(){
  const blocks=["245677","426577","562556","655265","775624","776542"].map(s=>Array.from(s,Number));
  const mode=byId("counter").selectedIndex;
  const ids=indices(12).slice(mode===2?1:0);
  const a=ids.map(i=>ids.map(j=>i===j?0:blocks[i>>1][j>>1]-(mode===2&&(i===1||j===1)?1:0)));
  const labels=ids.map(i=>mode===2&&i===1?"u":i+1);
  matrixView("counterGrid",mode?a:blocks,mode?labels:[..."ABCDEF"]);
  const kraft=a.every((r,i)=>sum(r.map((t,j)=>i===j?0:2**(-t)))===0.5);
  const m=sum(a.flat().map(t=>t*2**(-t)));
  let slack=Infinity;
  a.forEach((r,i)=>r.forEach((t,j)=>r.forEach((u,k)=>{
    if(i!==j&&j!==k&&i!==k)slack=Math.min(slack,t+u-a[j][k]-2);
  })));
  byId("checks").textContent=labels.length+" leaves · Kraft "+(kraft?"holds":"fails")+" · M = "+m+" · minimum strong triangle slack = "+slack+".";
}

// Orthogonal rotations on a copy of the symmetric density matrix.
function eigenvalues(matrix){
  const a=matrix.map(r=>r.slice()), ix=indices(a.length);
  for(let iter=0;iter<2000;iter++){
    let p=0,q=1;
    for(const i of ix)for(const j of ix)
      if(i<j&&Math.abs(a[i][j])>Math.abs(a[p][q])){p=i;q=j;}
    const v=a[p][q],x=a[p][p],y=a[q][q];
    if(Math.abs(v)<1e-14)break;
    const theta=Math.atan2(2*v,y-x)/2,c=Math.cos(theta),s=Math.sin(theta);
    for(const k of ix)if(k!==p&&k!==q){
      const f=a[p][k],g=a[q][k];
      a[p][k]=a[k][p]=c*f-s*g;
      a[q][k]=a[k][q]=s*f+c*g;
    }
    a[p][p]=c*c*x+s*s*y-2*c*s*v;
    a[q][q]=s*s*x+c*c*y+2*c*s*v;
    a[p][q]=a[q][p]=0;
  }
  return ix.map(i=>a[i][i]).sort((a,b)=>a-b);
}

function showTree(shape,start,flow){
  const labels=indices(8).map(i=>i+1);
  byId("shape8").value=shape;byId("start8").value=start;
  const sketch=byId("walk").querySelector("svg").cloneNode(true);
  sketch.querySelectorAll(".leaf").forEach((leaf,i)=>{
    const choose=()=>{byId("start8").value=i+1;byId("start8").onchange();};
    leaf.onclick=choose;
    leaf.onkeydown=e=>{
      if(e.key==="Enter"||e.key===" "){
        e.preventDefault();choose();byId("drawing8").querySelectorAll(".leaf")[i].focus();
      }
    };
  });
  byId("drawing8").className="walk";
  byId("drawing8").replaceChildren(sketch);
  const lengths=labels.map(i=>{
    const f=flow(i);
    return labels.map(j=>i===j?0:f.sigma[j]+1);
  });
  const w=lengths.map(r=>r.map(t=>t?2**(-t):0));
  const mode=byId("matrix8").selectedIndex;
  matrixView("grid8",lengths.map(r=>r.map(t=>t?(mode>=3?+(t===mode-1):[t,"1/"+2**t,"1/"+2**(t-1)][mode]):0)),labels,start-1);
  const cherries=lengths.flat().filter(t=>t===2).length/2;
  const h=lengths.map(r=>sum(r.map(t=>t?(t-1)*2**(1-t):0)));
  byId("stat8").textContent=cherries+" cherries · H"+ "("+start+") = "+h[start-1]+" bits · total entropy = "+sum(h)+" bits · M = "+sum(lengths.flat().map(t=>t*2**(-t)))+".";
  const groups=new Map();
  for(const x of eigenvalues(w)){
    const k=x.toFixed(6);groups.set(k,(groups.get(k)||0)+1);
  }
  byId("eigs").textContent=Array.from(groups,([k,m])=>k+(m>1?" × "+m:"")).join("  ·  ");
  const axis=x=>40+640*(x+.25);
  let dots="";
  for(const [x,count] of groups){
    for(let i=0;i<count;i++){
      dots+='<circle cx="'+axis(+x)+'" cy="'+(80-17*i)+'" r="6" fill="'+(+x===-.25?'var(--start)':'var(--water)')+'"/>';
    }
  }
  byId("spectralPlot").innerHTML='<svg viewBox="0 0 560 130" aria-hidden="true"><path d="M40 95 H520 M200 10 V99" stroke="currentColor" opacity=".55"/>'+dots+'<g font-size="16" text-anchor="middle" fill="currentColor"><text x="40" y="118">−¼</text><text x="200" y="118">0</text><text x="520" y="118">½</text></g></svg>';
  const order=labels.slice(start-1).concat(labels.slice(0,start-1));
  byId("orders").textContent="Compatible traversal "+order.concat(start).join(" → ")+". Tour length = "+sum(order.map((v,i)=>lengths[v-1][order[(i+1)%8]-1]))+" edges.";
}
function projectTrees(res,d,picked,tau,name){
  const data=res.map(({t,L})=>{
    const x=2**(1-tau(t,1,2));
    return {x,y:Math.max(0,L-x*d[0]),selected:name(t)===picked};
  });
  const top=Math.max(...data.map(p=>p.y))||1;
  const X=x=>65+1150*(x-.125),Y=y=>210-175*y/top;
  const line=x=>res[0].L-x*d[0];
  const plot=byId("proj");
  plot.innerHTML='<svg viewBox="0 0 560 262" role="img" aria-label="BME projection and lower supporting line"><clipPath id="window5"><rect x="36" width="495" y="12" height="203"/></clipPath><path d="M36 15 V210 H531" stroke="currentColor" fill="none"/><g clip-path="url(#window5)"><path d="M65 '+Y(line(.125))+' L'+X(.5)+' '+Y(line(.5))+'" stroke="var(--water)" stroke-width="2"/>'+
  data.sort((a,b)=>a.selected-b.selected).map(p=>'<circle cx="'+X(p.x)+'" cy="'+Y(p.y)+'" r="'+(p.selected?7:4)+'" fill="'+(p.selected?'var(--start)':'var(--ink)')+'"/>').join("")+
  '</g><g text-anchor="middle" fill="currentColor" font-size="16"><text x="65" y="239">⅛</text><text x="'+X(.25)+'" y="239">¼</text><text x="'+X(.5)+'" y="239">½</text><text x="282" y="253">Weight of pair 1, 2</text><text x="95" y="19">'+top.toPrecision(4)+'</text></g></svg>';
  const p=data.find(v=>v.selected);
  byId("projText").textContent="Selected weight "+p.x+" · other pairs "+p.y.toPrecision(6)+" · optimum "+res[0].L.toPrecision(6);
  let lo=0,hi=Infinity;
  for(const q of data){
    const dx=p.x-q.x,dy=q.y-p.y;
    if(dx>0)hi=Math.min(hi,dy/dx);
    else if(dx<0)lo=Math.max(lo,dy/dx);
    else if(dy < -1e-12*top)hi=-Infinity;
  }
  const format=x=>Number(x.toPrecision(6));
  byId("cone").textContent=lo>hi+1e-12*top?
    "No nonnegative value of d₁₂ makes this tree optimal.":
    "This tree is optimal for d₁₂ in ["+format(lo)+", "+(hi===Infinity?"∞)":format(Math.max(lo,hi))+"]")+".";
  const slider=byId("slope");
  slider.max=Math.max(...d.slice(1).map(x=>2*x),d[0])||1;slider.value=d[0];
}
async function bench(){
  const f=byId("family"), m=byId("measure");
  try{
    const reply=await fetch("hard-set.csv");
    if(!reply.ok)throw Error();
    const [names,...lines]=(await reply.text()).trim().split(/\r?\n/).map(s=>s.split(","));
    const data=lines.map(r=>Object.fromEntries(names.map((k,i)=>[k,r[i]])));
    for(const name of new Set(data.map(r=>r.dataset)))f.add(new Option(name,name));
    f.value="M43";
    function draw(){
      const rows=data.filter(r=>r.dataset===f.value);
      const keys=["bc_","bb_"].map(k=>k+m.value);
      const max=Math.max(...rows.flatMap(r=>keys.map(k=>Number(r[k])||0)),m.value==="time"?3600:0);
      const table=document.createElement("table");
      table.innerHTML="<thead><tr><th>Taxa</th><th>UBT-BC</th><th>MP-BB</th></tr></thead>";
      const body=table.createTBody();
      for(const row of rows){
        const tr=body.insertRow();tr.insertCell().textContent=row.n;
        keys.forEach((k,i)=>{
          const td=tr.insertCell(),v=row[k],bar=document.createElement("div");
          td.textContent=v===">3600"?"Timed out":v;
          bar.className="barPlot "+(i?"bb":"bc");
          bar.style.width=(v===">3600"?100:100*(Number(v)||0)/max)+"%";
          td.append(bar);
        });
      }
      byId("chart").replaceChildren(table);
    }
    f.onchange=m.onchange=draw;draw();
  }catch{byId("chart").textContent="The table could not load. Use the CSV below.";}
}
function initLab({flow,change}){
  for(const i of indices(8))byId("start8").add(new Option(i+1,i+1));
  window.updateTree=(shape,start)=>showTree(shape,start,flow);
  const refresh=()=>change(byId("shape8").value,+byId("start8").value);
  for(const id of ["shape8","start8","matrix8"])byId(id).onchange=refresh;
  byId("counter").onchange=checkCounterexample;
  checkCounterexample();refresh();bench();
  byId("slope").oninput=e=>{
    const input=document.querySelector("#dist input");
    input.value=e.target.value;input.dispatchEvent(new CustomEvent("varydistance"));
  };
  byId("print").onclick=()=>window.print();
  initPortfolio();
  const setPart=initNavigation();
  const links=[...document.querySelectorAll("#outline a")];
  const heads=links.map(a=>byId(a.hash.slice(1)));
  function mark(){
    const active=heads.findLastIndex(h=>h.getBoundingClientRect().top<=152);
    const old=document.querySelector("#outline [aria-current]");
    if(old===links[active])return;
    setPart(links[active]);
    if(old)old.removeAttribute("aria-current");
    if(active<0)return;
    const a=links[active],nav=a.closest("nav");
    a.setAttribute("aria-current","location");
    if(getComputedStyle(nav).position==="sticky"){
      const y=a.getBoundingClientRect().top-nav.getBoundingClientRect().top;
      if(y<20||y>nav.clientHeight-46)nav.scrollTop+=y-nav.clientHeight/2;
    }
  }
  window.addEventListener("scroll",mark,{passive:true});window.addEventListener("resize",mark);mark();
}
let closedProofs=[];
window.addEventListener("beforeprint",()=>{
  closedProofs=[...document.querySelectorAll("details:not([open])")];
  closedProofs.forEach(d=>d.open=true);
});
window.addEventListener("afterprint",()=>closedProofs.forEach(d=>d.open=false));

// Both navigation views use the same chapter list and anchor IDs.
function initNavigation(){
  const sections=byId("sections"),toggle=byId("menuToggle");
  const groups=[],owners=new Map();
  function close(except){
    for(const g of groups)if(g!==except)g.open=false;
  }
  function mobile(open){
    sections.classList.toggle("expanded",open);
    toggle.setAttribute("aria-expanded",open);
  }
  for(const heading of document.querySelectorAll("#outline h3")){
    const group=document.createElement("details"),title=document.createElement("summary");
    title.textContent=heading.textContent.split("·").pop().trim();
    const list=heading.nextElementSibling.cloneNode(true);
    list.querySelectorAll("a").forEach(a=>{
      a.removeAttribute("id");
      owners.set(a.hash,{a,title});
    });
    group.append(title,list);
    group.addEventListener("toggle",()=>{if(group.open)close(group);});
    groups.push(group);sections.append(group);
  }
  toggle.onclick=()=>mobile(!sections.classList.contains("expanded"));
  document.addEventListener("click",e=>{
    if(!e.target.closest(".primary")||e.target.closest(".primary a")){close();mobile(false);}
  });
  document.addEventListener("focusin",e=>{
    if(!e.target.closest(".primary")){close();mobile(false);}
  });
  document.addEventListener("keydown",e=>{
    if(e.key!=="Escape")return;
    const opened=groups.find(g=>g.open);
    if(opened){close();opened.firstChild.focus();}
    else if(sections.classList.contains("expanded")){mobile(false);toggle.focus();}
  });
  const overview=sections.firstElementChild;
  overview.setAttribute("aria-current","location");
  return link=>{
    sections.querySelectorAll("[aria-current]").forEach(a=>a.removeAttribute("aria-current"));
    const item=owners.get(link?.hash);
    if(item){
      item.title.setAttribute("aria-current","true");
      item.a.setAttribute("aria-current","location");
    }else overview.setAttribute("aria-current","location");
  };
}

function initPortfolio(){
  const rho=byId("rho"),out=byId("quartets");
  const labels=["ABCD","ACBD","ADBC"];
  const ns="http://www.w3.org/2000/svg";
  function add(svg,tag,attrs,text){
    const e=document.createElementNS(ns,tag);
    for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);
    if(text)e.textContent=text;
    svg.append(e);
  }
  const figures=labels.map(order=>{
    const f=document.createElement("figure"),g=document.createElementNS(ns,"svg");
    g.setAttribute("viewBox","0 0 200 146");g.setAttribute("aria-hidden","true");
    add(g,"path",{d:"M24 24 L64 73 L24 122 M64 73 H136 M176 24 L136 73 L176 122"});
    for(const x of [64,136])add(g,"circle",{cx:x,cy:73,r:5,class:"joint"});
    [...order].forEach((letter,i)=>{
      const x=i<2?24:176,y=i%2?122:24;
      add(g,"circle",{cx:x,cy:y,r:19});
      add(g,"text",{x,y:y+1},letter);
    });
    const caption=document.createElement("figcaption");
    f.append(g,caption);out.append(f);
    return {f,caption};
  });
  function update(){
    const r=+rho.value,d=Math.sqrt((1-r)/2);
    const scores=[0.35+d,0.175+1.5*d,0.175+1.5*d];
    const min=Math.min(...scores);
    byId("rhoValue").value=r.toFixed(3);
    scores.forEach((v,i)=>{
      const {f,caption}=figures[i],label=labels[i];
      f.classList.toggle("winner",v-min<1e-12);
      caption.textContent=label.slice(0,2)+" | "+label.slice(2)+"\n"+v.toFixed(5);
    });
    byId("interpret").textContent=(r<0.755?"AB | CD is uniquely optimal.":r>0.755?
      "AC | BD and AD | BC share the minimum.":"All three trees are optimal.")+
      " Cross-group distance = "+d.toFixed(4)+".";
  }
  rho.oninput=update;
  byId("breakpoint").onclick=()=>{rho.value="0.755";update();};
  update();
}
