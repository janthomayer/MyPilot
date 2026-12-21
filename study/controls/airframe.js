// Original low-wing trainer mesh. All controls are hinged in body coordinates.
const MPAirframe=(()=>{
 const {rad,sin,cos,clamp,mix}=MPFlight;
 function mesh(){
   const faces=[],points=[],colors={};
   const pearl='#e5edf5',dark='#122b48',ink='#294b70',trim='#0e97aa',light='#69edec',metal='#617c99',rubber='#142134',glass='#4496b3';
   let part='';
   // Adjacent faces reuse vertices within the same part, including curved surfaces.
   const vertices=new Map();
   function vertex(v){
     let i=vertices.get(v);
     if(i!==undefined&&points[i].part===part)return i;
     i=points.length;points.push({v,part});vertices.set(v,i);return i;
   }
   function tri(a,b,c,col){
     const u=b.map((n,i)=>n-a[i]),v=c.map((n,i)=>n-a[i]);
     const x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0];
     const l=Math.hypot(x,y,z)||1;
     const base=colors[col]??(colors[col]=parseInt(col.slice(1),16));
     faces.push([vertex(a),vertex(b),vertex(c),base,clamp(.65+.38*Math.abs((-.38*x+.18*y+.9*z)/l),.55,1.08),part]);
   }
   function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
   function sweep(rows,n,fn,color){
     const rings=rows.map(r=>Array.from({length:n},(_,i)=>fn(r,i*360/n)));
     for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
       const k=(i+1)%n,a=rings[j-1],b=rings[j];
       quad(a[i],a[k],b[k],b[i],typeof color==='function'?color(j,i):color);
     }
   }
   function ell([x,y,z],a,b,c,color,n=12){
     sweep([-90,-60,-30,0,30,60,90],n,(p,q)=>[x+a*cos(p)*cos(q),y+b*cos(p)*sin(q),z+c*sin(p)],color);
   }
   function rod(a,b,w,col){
     const u=b.map((e,i)=>e-a[i]);const len=Math.hypot(...u);
     const d=Math.hypot(u[0],u[1]);const v=d?[u[1]/d,-u[0]/d,0]:[1,0,0];
     const q=v.map((_,i)=>(u[(i+1)%3]*v[(i+2)%3]-u[(i+2)%3]*v[(i+1)%3])/len);
     sweep([a,b],7,(p,t)=>p.map((e,i)=>e+w*(cos(t)*v[i]+sin(t)*q[i])),col);
   }
   const fus=[[-4.28,.045,.095,.24],[-3.9,.125,.19,.24],[-3.1,.19,.25,.2],[-2.2,.29,.315,.16],[-1.4,.43,.41,.109],[-.83,.56,.47,.055],[-.18,.645,.505,.005],[.51,.64,.525,.01],[1.14,.55,.49,.038],[1.72,.485,.437,.055],[2.12,.385,.354,.065],[2.23,.27,.25,.08],[2.25,0,0,.08]];
   sweep(fus,36,([y,w,h,z],a)=>[w*cos(a),y,z+h*sin(a)],(j,i)=>{
     const h=sin((i+.5)*10);return h<-.63?dark:h<-.40?trim:h<-.19?ink:pearl;
   });
   // Bubble canopy with a deep blue roof, shoulder rail and arched windscreen.
   const canopy=[[-1.51,.04,.05,.38],[-1.15,.345,.31,.405],[-.75,.492,.48,.385],[-.25,.567,.606,.35],[.24,.586,.615,.335],[.63,.536,.54,.34],[.93,.469,.403,.365],[1.27,.342,.165,.391],[1.42,.16,.03,.43]];
   const cv=([y,w,h,z],a)=>[w*cos(a),y,z+h*sin(a)];
   sweep(canopy,28,cv,(j,i)=>sin((i+.5)*360/28)<.13?dark:j<=2?'#34718c':i===9||i===5?'#83c8d7':i===7?'#6cbbd1':glass);
   for(const k of [1,3,6,8])for(let i=0;i<14;i++)rod(cv(canopy[k],i*180/14),cv(canopy[k],(i+1)*180/14),k===3?.029:.019,k===3?pearl:ink);
   for(let j=1;j<canopy.length;j++)for(const a of [0,180])rod(cv(canopy[j-1],a),cv(canopy[j],a),.026,pearl);
   sweep([[2.2,.245],[2.295,.262],[2.38,.238],[2.55,.13],[2.63,0]],22,([y,r],a)=>[r*cos(a),y,.08+r*sin(a)],(j)=>j===1?dark:pearl);
   for(const a of [16,136,256]){
     const blade=(r,k)=>[r*cos(a)-k*sin(a),2.264,.08+r*sin(a)+k*cos(a)];
     for(const [start,end,col] of [[.18,.79,dark],[.79,.815,light],[.815,.91,ink]]){
       quad(blade(start,-.055),blade(start,.061),blade(end,.045),blade(end,-.046),col);
     }
   }
   function gear(x,y,z){
     rod([.42*x,y+.12,-.25],[x,y,z],.05,metal);
     ell([x,y,z],.119,.235,.234,rubber);
     ell([x,y-.08,z+.065],.141,.387,.16,pearl);
     ell([x,y-.03,z+.124],.115,.28,.108,trim);
   }
   gear(0,1.65,-1.025);
   for(const side of [-1,1]){
     gear(side*1.03,-.31,-1.01);
     const wing=(s,y,z)=>[side*s,y,-.235+.057*s+z];
     const leading=s=>.84-.117*s;
     const hinge=-.553;
     for(const [a,b,col] of [[.34,2.52,pearl],[2.52,4.6,pearl],[4.6,4.72,trim],[4.72,4.83,ink],[4.83,5.08,pearl]]){
       const profile=(s,t)=>wing(s,mix(leading(s),hinge,t[0]),t[1]*(1-.095*s));
       const pf=[[0,0],[.026,.061],[.11,.104],[.33,.142],[.55,.134],[.81,.091],[1,.048],[1,-.04],[.52,-.063],[.16,-.054],[.032,-.032],[0,0]];
       for(let i=1;i<pf.length;i++){
         const p=pf[i-1],q=pf[i];
         quad(profile(a,p),profile(b,p),profile(b,q),profile(a,q),i===1?metal:col);
       }
     }
     function surface(a,b,w1,w2,color){
       const p=(s,dy,h)=>wing(s,hinge-dy,h);
       for(const k of [-1,1])quad(p(a,0,k*.037),p(b,0,k*.026),p(b,w2,k*.007),p(a,w1,k*.007),color);
       for(const [s,w] of [[a,w1],[b,w2]])quad(p(s,0,.035),p(s,w,.008),p(s,w,-.008),p(s,0,-.035),color);
       rod(p(a,0,.038),p(b,0,.03),.013,metal);
     }
     surface(.48,2.51,.5,.386,'#b5cadb');
     part=side===1?'right':'left';surface(2.54,4.91,.384,.273,trim);
     part='';surface(4.93,5.075,.268,.24,pearl);
     const tip=(y,z)=>wing(5.06+.22*z,y,z);
     quad(tip(.24,0),tip(-.79,0),tip(-.72,.43),tip(-.51,.453),trim);
     quad(tip(-.51,.453),tip(-.72,.43),tip(-.69,.55),tip(-.595,.55),pearl);
     ell(tip(.10,.061),.065,.103,.057,side===1?'#47ff99':'#ff5169',8);
     // Fixed horizontal tail and split elevator, with trim tab on the elevator.
     const tail=(s,y,z=0)=>[side*s,y,.233+z];
     quad(tail(.06,-3.04),tail(1.7,-3.36),tail(1.7,-3.95),tail(.06,-3.95),pearl);
     rod(tail(.06,-3.04),tail(1.7,-3.36),.04,pearl);
     quad(tail(1.59,-3.34,.005),tail(1.69,-3.36,.005),tail(1.69,-3.95,.005),tail(1.59,-3.95,.005),trim);
     part='elev';
     quad(tail(.15,-3.951),tail(1.7,-3.951),tail(1.7,-4.22),tail(.15,-4.22),trim);
     for(const [a,b] of [[.15,.26],[1.24,1.66]])quad(tail(a,-4.22),tail(b,-4.22),tail(b,-4.344),tail(a,-4.344),trim);
     rod(tail(.15,-3.95,.01),tail(1.7,-3.95,.01),.014,ink);
     part='tab';
     quad(tail(.26,-4.221),tail(1.24,-4.221),tail(1.24,-4.346),tail(.26,-4.346),light);
     part='';
   }
   const fin=(y,z,x=0)=>[x,y,z];
   for(const k of [-.04,.04]){
     quad(fin(-2.84,.32,k),fin(-3.87,1.62,k),fin(-4.074,1.61,k),fin(-4.074,.34,k),pearl);
     quad(fin(-3.08,.48,k*1.04),fin(-3.81,1.28,k*1.04),fin(-4.075,1.34,k*1.04),fin(-4.075,1.10,k*1.04),ink);
     quad(fin(-3.28,.53,k*1.05),fin(-4.075,.99,k*1.05),fin(-4.075,.78,k*1.05),fin(-3.93,.72,k*1.05),trim);
   }
   rod(fin(-2.84,.32),fin(-3.87,1.62),.041,pearl);
   rod(fin(-4.074,.34),fin(-4.074,1.61),.043,metal);
   ell(fin(-3.98,1.62),.056,.096,.043,'#ff746d',8);
   part='rud';
   quad(fin(-4.077,.41),fin(-4.077,1.61),fin(-4.44,1.59),fin(-4.562,.44),trim);
   rod(fin(-4.077,.41),fin(-4.077,1.61),.019,dark);
   return {faces,points};
 }
 function rotateX(v,a,y,z){
    const Y=v[1]-y,Z=v[2]-z;
    return [v[0],y+Y*cos(a)-Z*sin(a),z+Y*sin(a)+Z*cos(a)];
 }
 function hinge(v,part,s){
    if(part==='left'||part==='right')return rotateX(v,-s[part],-.553,-.235+.057*Math.abs(v[0]));
    if(part==='rud'){
      const d=v[1]+4.077;return [v[0]*cos(s.rud)-d*sin(s.rud),-4.077+v[0]*sin(s.rud)+d*cos(s.rud),v[2]];
    }
    if(part==='tab')v=rotateX(v,-s.tab,-4.22,.233);
    return part==='tab'||part==='elev'?rotateX(v,-s.elev,-3.95,.233):v;
 }
 function camera(s,W,H,az,el){
   const ca=cos(az),sa=sin(az),ce=cos(el),se=sin(el);
   const cp=cos(s.theta),sp=sin(s.theta),cb=cos(s.phi),sb=sin(s.phi),cy=cos(s.psi),sy=sin(s.psi);
   function turn([x,y,z]){
     const h=x*cb+z*sb,k=-x*sb+z*cb;
     const f=y*cp-k*sp;
     return [cy*h+sy*f,cy*f-sy*h,k*cp+y*sp];
   }
   function proj([x,y,z]){return [x*ca+y*sa,z*ce+(y*ca-x*sa)*se,x*sa*ce-y*ca*ce+z*se]}
   // Keep the scale fixed during a control sweep; avoid a zoom as the wings bank.
   const span=Math.max(7,10.7*Math.abs(ca),8.1*Math.abs(sa));
   const scale=Math.min(W*.84/span,H*.76/Math.max(4.7,7.8*Math.abs(se),s.turn?10*Math.abs(sb)+1.2:5.7));
   const center=proj([0,-.76,.17]);
   function project(v,body=true){
     const p=proj(body?turn(v):v);
     return [W*.5+(p[0]-center[0])*scale,H*.52-(p[1]-center[1])*scale,p[2]];
   }
   return {project,scale};
 }
 // Small z-buffer rasterizer. No WebGL requirement, remote assets or model downloads.
 function raster(canvas){
   const {faces,points}=mesh();
   const ctx=canvas.getContext('2d');let frame,pixels,zbuf;
   function triangle(a,b,c,color,w,h){
     if(a[1]>b[1])[a,b]=[b,a];if(b[1]>c[1])[b,c]=[c,b];if(a[1]>b[1])[a,b]=[b,a];
     const dy=c[1]-a[1];if(dy<.01)return;
     const y0=Math.max(0,Math.ceil(a[1])),y1=Math.min(h,Math.ceil(c[1]));
     for(let y=y0;y<y1;y++){
       const u=(y-a[1])/dy;
       const d=y<b[1]?a:b,e=y<b[1]?b:c;
       const v=(y-d[1])/(e[1]-d[1]||1);
       let l=mix(a[0],c[0],u),r=mix(d[0],e[0],v),z=mix(a[2],c[2],u),end=mix(d[2],e[2],v);
       if(l>r){[l,r]=[r,l];[z,end]=[end,z]}
       const i=Math.max(0,Math.ceil(l)),j=Math.min(w,Math.ceil(r)),dz=(end-z)/(r-l||1);
       z+=(i-l)*dz;
       for(let k=w*y+i,stop=w*y+j;k<stop;k++,z+=dz)if(z>zbuf[k]){pixels[k]=color;zbuf[k]=z}
     }
   }
   const coords=points.map(()=>[0,0,0]);
   return function(s,project,w,h,ratio){
     if(canvas.width!==w||canvas.height!==h||!frame){
        canvas.width=w;canvas.height=h;frame=ctx.createImageData(w,h);
        pixels=new Uint32Array(frame.data.buffer);zbuf=new Float32Array(w*h);
     }
     pixels.fill(0);zbuf.fill(-100);
     for(let i=0;i<points.length;i++){
       const {v,part}=points[i],p=project(hinge(v,part,s)),q=coords[i];
       q[0]=p[0]*ratio;q[1]=p[1]*ratio;q[2]=p[2];
     }
     for(const [a,b,c,base,shade,part] of faces){
       const relevant=(s.turn||s.type==='roll')&&(part==='left'||part==='right')||
        (s.turn||s.type==='pitch')&&(part==='elev'||part==='tab')||
        (s.turn||s.type==='yaw'||s.id==='adverse')&&part==='rud';
       const col=base===0x0e97aa&&relevant?0xffb54a:base;
       const rgb=0xff000000|(Math.min(255,(col&255)*shade)<<16)|(Math.min(255,((col>>8)&255)*shade)<<8)|(Math.min(255,(col>>16)*shade)|0);
       triangle(coords[a],coords[b],coords[c],rgb,w,h);
     }
     ctx.putImageData(frame,0,0);
   };
 }
 return {raster,camera,hinge};
})();
