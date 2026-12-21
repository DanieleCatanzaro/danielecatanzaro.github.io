/* A six-leaf example. Distances are integers in units of 10^-8.
   With six leaves, 16p is integral, including in the row relaxation. */
(() => {
  "use strict";
  const get=id=>document.getElementById(id);
  const values=(id,v)=>{get(id).textContent=v;};
  const range=n=>Array.from({length:n},(_,i)=>i);
  const pairs=range(6).flatMap(i=>range(i).map(j=>[j,i]));
  const primates=[
    [0,7514460,6902080,6976330,6699810,7976310],
    [7514460,0,225489,498322,1979430,2882400],
    [6902080,225489,0,595773,1941030,2853350],
    [6976330,498322,595773,0,1823840,2845160],
    [6699810,1979430,1941030,1823840,0,3297580],
    [7976310,2882400,2853350,2845160,3297580,0]
  ];
  const data=[primates,range(6).map(i=>range(6).map(j=>i===j?0:(i>>1)===(j>>1)?200000000:400000000))];
  const leaves=[];
  function make(edges,n,path){
    const graph=range(10).map(()=>[]);
    for(const [u,v] of edges){graph[u].push(v);graph[v].push(u);}
    function side(u,v){return u<6?[u]:graph[u].filter(k=>k!==v).flatMap(k=>side(k,u));}
    const cut=edges.map(([u,v])=>side(u,v));
    const tau=range(n).map(i=>range(n).map(j=>cut.filter(S=>S.includes(i)!==S.includes(j)).length));
    const node={edges,n,path,graph,cut,tau,children:[],size:1};
    if(n===6){node.index=leaves.length;leaves.push(node);}
    else {
      node.children=edges.map(([u,v],k)=>{
        const E=edges.slice(),w=n+4;
        E.splice(k,1,[u,w],[w,v],[w,n]);
        return make(E,n+1,path.concat(k+1));
      });
      node.size=node.children.reduce((s,c)=>s+c.size,0);
    }
    return node;
  }
  const root=make([[0,6],[1,6],[2,6]],3,[]);
  const score=(t,D)=>pairs.reduce((s,[i,j])=>s+D[i][j]*2**(5-t.tau[i][j]),0);
  function bound(t,D){
    let total=0;
    for(const i of range(6)){
      let units=11; // 16 minus the five compulsory units
      for(const j of range(6).filter(j=>i!==j).sort((j,k)=>D[i][j]-D[i][k])){
        const cap=i<t.n&&j<t.n?2**(5-t.tau[i][j]):8;
        const extra=Math.min(units,cap-1);
        total+=(1+extra)*D[i][j];units-=extra;
      }
      if(units)throw Error("Infeasible row");
    }
    return total/2;
  }
  const fmt=v=>(v/16e8).toFixed(13).replace(/0+$/, "").replace(/\.$/, "");
  const label=S=>S.slice().sort().map(i=>i+1).join("");
  const names=t=>t.edges.flatMap(([u,v],k)=>{
    if(u<6||v<6)return [];
    const a=t.cut[k],b=range(t.n).filter(i=>!a.includes(i));
    return [label(a.length<=b.length?a:b)];
  }).sort().join(" · ")||"—";
  function display(id,t,selected=-1){
    const g=t.graph,internal=range(10).filter(i=>i>=6&&g[i].length);
    const inner=u=>g[u].filter(v=>v>=6);
    const tips=u=>g[u].filter(v=>v<6);
    const hub=internal.find(u=>inner(u).length===3);
    const coords=[];
    if(hub!==undefined||t.n===3){
      const center=hub??6;
      coords[center]=[260,147];
      g[center].forEach((u,k)=>{
        const a=-Math.PI/2+k*Math.PI*2/3;
        const point=(r,w)=>[260+1.55*r*Math.cos(w),147+r*Math.sin(w)];
        coords[u]=point(u<6?110:61,a);
        tips(u).forEach((v,j)=>coords[v]=point(123,a+(j?1:-1)*.52));
      });
    }else{
      const spine=[internal.find(u=>inner(u).length===1)];
      while(spine.length<internal.length)spine.push(inner(spine.at(-1)).find(v=>!spine.includes(v)));
      spine.forEach((u,k)=>{
        const x=98+324*k/(spine.length-1);
        coords[u]=[x,146];
        tips(u).forEach((v,j)=>coords[v]=k===0||k===spine.length-1?
          [x+(k?65:-65),j?231:61]:[x,k===1?35:255]);
      });
    }
    const svg=get(id);
    svg.replaceChildren();
    function draw(tag,attrs,text){
      const el=document.createElementNS("http://www.w3.org/2000/svg",tag);
      for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
      if(text)el.textContent=text;
      svg.append(el);
    }
    t.edges.forEach(([u,v],k)=>{
      const [x1,y1]=coords[u],[x2,y2]=coords[v];
      draw("line",{x1,y1,x2,y2,class:selected>=0&&t.cut[k].includes(0)!==t.cut[k].includes(selected)?"lit":""});
    });
    coords.forEach(([cx,cy],i)=>{
      draw("circle",{cx,cy,r:i<6?19:5,class:i>=6?"joint":i===selected||i===0&&selected>=0?"lit":""});
      if(i<6)draw("text",{x:cx,y:cy+7},i+1);
    });
  }
  // Fix leaf 1 as the start of the contour. Each bit selects the order
  // of the two branches away from the start at one internal vertex.
  function tours(t){
    const walks=range(16).map(mask=>{
      function visit(u,parent){
        if(u<6)return [u];
        const kids=t.graph[u].filter(k=>k!==parent);
        if(mask & (1<<(u-6)))kids.reverse();
        return kids.flatMap(k=>visit(k,u));
      }
      return [0,...visit(t.graph[0][0],0),0];
    });
    const costs=walks.map(order=>order.slice(1).reduce((s,j,k)=>s+primates[order[k]][j],0));
    const total=costs.reduce((x,y)=>x+y,0);
    if(total!==2*score(t,primates)||new Set(walks.map(String)).size!==16)throw Error("Invalid contour");
    function show(){
      const k=+get("tour6").value;
      values("tourCount",k+1+" / 16");
      values("tourCost",fmt(16*costs[k]));
      values("tourMean",fmt(total));
      values("doubleL",fmt(2*score(t,primates)));
      values("sequence6",walks[k].map(x=>x+1).join(" → "));
      const svg=get("tourDrawing");
      const xy=range(6).map(i=>[260+193*Math.sin(i*Math.PI/3),145-115*Math.cos(i*Math.PI/3)]);
      const path=xy.map(pair=>pair.join(",")).join(" ");
      svg.innerHTML='<polygon points="'+path+'" stroke="var(--water)" fill="none" stroke-width="2.5"/>'+
        xy.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="20" class="'+(i===0?"lit":"")+'"/><text x="'+x+'" y="'+(y+7)+'">'+(1+walks[k][i])+'</text>').join("")+
        '<text x="260" y="152">'+(costs[k]/1e8).toFixed(8)+'</text>';
    }
    get("tour6").oninput=show;show();
  }
  function rankPairs(){
    const total=primates.map(row=>row.reduce((a,b)=>a+b,0));
    const rows=pairs.map(([i,j])=>{
      const d=primates[i][j];
      return [String(i+1)+(j+1),d,total[i],total[j],4*d-total[i]-total[j]];
    });
    const col=get("njOrder").selectedIndex?1:4;
    rows.sort((a,b)=>a[col]-b[col]);
    const target=get("njRows");
    target.replaceChildren();
    for(const row of rows){
      const tr=target.insertRow();
      row.forEach((v,k)=>tr.insertCell().textContent=k?(v/1e8).toFixed(8):v);
      if(row[col]===rows[0][col])tr.cells[col].className="marked";
    }
  }
  get("njOrder").onchange=rankPairs;
  rankPairs();
  const select=get("topology"),dest=get("destination");
  function inspect(){
    const t=leaves[+select.value-1],j=+dest.value-1;
    display("sixTree",t,j);tours(t);
    values("splits6",names(t));
    const k=t.tau[0][j];
    values("pair6","τ = "+k+"    ·    p = 1/"+2**(k-1));
    values("rank6",select.value+" / 105");
    const H=t.tau.map(row=>row.reduce((s,v)=>s+(v?(v-1)*2**(1-v):0),0));
    values("entropy6",H.join("  +  ")+"  =  "+H.reduce((a,b)=>a+b,0));
    values("score6",fmt(score(t,primates)));
    const matrix=get("matrix6");
    matrix.replaceChildren();
    const header=matrix.insertRow();
    for(const v of ["τ",1,2,3,4,5,6])header.insertCell().textContent=v;
    t.tau.forEach((row,i)=>{
      const tr=matrix.insertRow();tr.insertCell().textContent=i+1;
      row.forEach((v,r)=>{
        const cell=tr.insertCell();cell.textContent=v;
        if(!i&&r===j||!r&&i===j)cell.className="marked";
      });
    });
  }
  select.oninput=dest.onchange=inspect;
  for(const [id,count] of [["threePairs",3],["twoPairs",2]]){
    get(id).onclick=()=>{select.value=leaves.find(t=>pairs.filter(([i,j])=>t.tau[i][j]===2).length===count).index+1;inspect();};
  }
  inspect();
  function quartet(){
    const x=+get("noise4").value/10;
    const sums=[4+x,6,6];
    const scores=sums.map(v=>(v+16+x)/4);
    values("x4",x.toFixed(1));
    get("q4").querySelectorAll("tr").forEach((row,i)=>{
      row.cells[1].textContent=sums[i].toFixed(1);
      row.cells[2].textContent=scores[i].toFixed(3);
      row.classList.toggle("marked",scores[i]===Math.min(...scores));
    });
    const [a,b,c]=sums.sort((x,y)=>x-y);
    values("fourGap","Δ = "+(c-b).toFixed(1)+"    ·    γ = "+((b-a)/4).toFixed(3));
  }
  get("noise4").oninput=quartet;quartet();
  let events=[],step=0;
  function search(){
    const D=data[get("source6").selectedIndex];
    const audit=leaves.map(t=>score(t,D));
    let ub=audit[0],best=leaves[0],pruned=0,evaluated=0;
    events=[];step=0;
    function visit(t){
      const lb=t.n===6?audit[t.index]:bound(t,D);
      const old=ub;
      let action=0;
      if(t.n===6){
        evaluated++;
        if(lb<ub){ub=lb;best=t;action=1;}else action=2;
      }else if(lb>=ub){pruned+=t.size;action=3;}
      events.push({t,lb,old,ub,best,pruned,evaluated,action});
      if(action===0)t.children.forEach(visit);
    }
    visit(root);
    if(ub!==Math.min(...audit)||pruned+evaluated!==105)throw Error("Enumeration mismatch");
    get("step6").max=events.length-1;
    get("data6").textContent=D.map(row=>row.map(v=>(v/1e8).toFixed(8)).join("  ")).join("\n");
    render();
  }
  function render(){
    const e=events[step];
    display("partial6",e.t);
    values("stepCount",step+1+" / "+events.length);
    values("path6",["●",...e.t.path].join(" → "));
    values("bound6",fmt(e.lb));values("ub6",fmt(e.ub));values("old6",fmt(e.old));
    values("evaluated6",e.evaluated);values("skipped6",e.pruned);
    values("remaining6",105-e.evaluated-e.pruned);
    values("nodeSize",e.t.size);values("best6",names(e.best));
    get("action6").querySelectorAll("span").forEach((s,i)=>s.hidden=i!==e.action);
    get("step6").value=step;
    get("done6").hidden=step!==events.length-1;
    get("prev6").disabled=step===0;
    get("next6").disabled=step===events.length-1;
    get("lookup6").onclick=()=>{select.value=e.best.index+1;inspect();};
  }
  get("step6").oninput=e=>{step=+e.target.value;render();};
  get("source6").onchange=search;
  get("next6").onclick=()=>{step++;render();};
  get("prev6").onclick=()=>{step--;render();};
  get("finish6").onclick=()=>{step=events.length-1;render();};
  get("reset6").onclick=()=>{step=0;render();};
  search();
  window.drawComparison=rows=>{
    function plot(){
      const seconds=+get("seconds").value;
      values("limit",seconds+" s");
      for(const method of ["bc","bb"]){
        const completed=rows.filter(row=>Number(row[method+"_time"])<=seconds).length;
        get(method+"Bar").value=completed;
        values(method+"Count",completed+" / "+rows.length);
      }
    }
    get("seconds").oninput=plot;
    plot();
    const table=get("paired23");
    table.replaceChildren();
    for(const row of rows.filter(r=>r.n==="23")){
      const tr=table.insertRow();
      [row.dataset,row.bc_gap,row.bb_gap,row.bc_time,row.bb_time].forEach(v=>tr.insertCell().textContent=v);
      tr.cells[Number(row.bc_time)<(Number(row.bb_time)||Infinity)?3:4].className="marked";
    }
  };
})();
