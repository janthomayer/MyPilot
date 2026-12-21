const MPDraw=(()=>{
  const {rad,sin,cos,clamp,mix}=MPFlight;
  const ice='#dff3ff',sky='#81cdff',gold='#ffc266',aqua='#60edda',coral='#ff9292',muted='#a9c5dc',axisC=['#ff8585','#6ce5a5','#79bcff'];
  const deg=x=>Math.abs(x)<.05?'0°':Number(Math.abs(x).toFixed(1)).toString().replace('.',',')+'°';
  function angle(x,side=false){
    return (Math.abs(x)<.05?'':side?(x>0?'→ ':'← '):(x>0?'↑ ':'↓ '))+deg(x);
  }
  function kit(g){
    function line(a,b,color,width=1,dash=[]){
      g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);g.moveTo(...a);g.lineTo(...b);g.stroke();g.setLineDash([]);
    }
    function arrow(a,b,color,width=2){
      const theta=Math.atan2(b[1]-a[1],b[0]-a[0]);
      const len=Math.min(9,Math.hypot(a[0]-b[0],a[1]-b[1])*.45);
      if(len<1)return;
      line(a,b,color,width);
      for(const delta of [-.48,.48])line(b,[b[0]-Math.cos(theta+delta)*len,b[1]-Math.sin(theta+delta)*len],color,width);
    }
    function circle(x,y,r,color,outline=false){
      g.beginPath();g.arc(x,y,r,0,Math.PI*2);
      if(outline){g.strokeStyle=color;g.lineWidth=1.5;g.stroke()}else{g.fillStyle=color;g.fill()}
    }
    function text(t,x,y,size,color=ice,align='center',weight=600){
      g.font=weight+' '+size+'px system-ui, sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(t,x,y);
    }
    function poly(points,color){
      g.beginPath();for(const p of points)g.lineTo(...p);g.closePath();g.fillStyle=color;g.fill();
    }
    function badge(t,x,y,c,W,H){
      g.font='600 12px system-ui, sans-serif';const w=g.measureText(t).width+16;
      x=clamp(x,w/2+6,W-w/2-6);y=clamp(y,14,H-14);
      g.fillStyle='#061522e6';g.beginPath();g.roundRect(x-w/2,y-11,w,22,6);g.fill();
      text(t,x,y,12,c);
    }
    return {line,arrow,circle,text,poly,badge};
  }
  function backdrop(g,W,H,s,el,cockpit){
    const {line,poly,text}=kit(g);
    const mid=cockpit?H*.5+s.theta*H/70:H*.6-el*H/220;
    const bg=g.createLinearGradient(0,0,0,H);
    bg.addColorStop(0,'#0c223d');bg.addColorStop(.65,'#244965');bg.addColorStop(1,'#0c1e35');
    g.fillStyle=bg;g.fillRect(0,0,W,H);
    if(cockpit){
      g.save();g.translate(W/2,H/2);g.rotate(-s.phi*rad);g.translate(-W/2,-H/2);
      g.fillStyle='#276c9d';g.fillRect(-W,-2*H,W*3,2*H+mid);
      g.fillStyle='#72503d';g.fillRect(-W,mid,W*3,H*3);line([-W,mid],[2*W,mid],ice,2);
      for(let a=-40;a<=40;a+=5)if(a){
        const y=mid-a*H/70,l=a%10===0?43:23;
        line([W/2-l,y],[W/2+l,y],ice,1.3);
        if(l>30)text(a+'°',W/2+l+21,y,11);
      }
      g.restore();
      for(const sign of [-1,1]){
        const x=W/2+sign*20;
        line([x,H/2],[W/2+sign*83,H/2],gold,5);line([x,H/2],[x,H/2+10],gold,4);
      }
      const dx=clamp(s.err)*W*.19,fy=H*.5+(s.theta-s.flow)*H/70;
      const fx=W*.5-dx;
      const {circle,badge}=kit(g);circle(fx,fy,7,aqua,true);
      line([fx-19,fy],[fx-7,fy],aqua,2);line([fx+7,fy],[fx+19,fy],aqua,2);line([fx,fy-14],[fx,fy-7],aqua,2);
      badge('Dráha letu',fx,fy+26,aqua,W,H);
      badge('Náklon '+angle(s.phi,true),W/2,22,ice,W,H);
      badge('Příď '+angle(s.theta),W/2,H-19,gold,W,H);
      return;
    }
    for(let i=0;i<3;i++){
      const pts=[[0,H]];
      for(let x=0;x<=W+4;x+=4){
        const t=x/W*960+100*i+s.heading*1.1;
        const y=H*(.78+.07*i)+H*(.041*Math.sin(t*.02)+.014*Math.sin(.066*t)+.006*Math.sin(.175*t));
        pts.push([x,y]);
      }
      pts.push([W,H]);poly(pts,['#324b61a0','#1b364eaa','#10283fd9'][i]);
    }
    for(let x=W*.5%38;x<W;x+=38)line([x,0],[x,H],'#afdfff0d');
    for(let y=H*.5%38;y<H;y+=38)line([0,y],[W,y],'#afdfff0d');
    line([0,H/2],[W,H/2],'#bbd8ef38',1,[7,6]);
    for(const x of [0,W])line([x,H/2],[x?W-20:20,H/2],'#aecfe8a6',2);
  }
  function renderer(makeCanvas){
    const layer=makeCanvas(),paint=MPAirframe.raster(layer);
    return (g,W,H,s,opts)=>{
      const {line,arrow,circle,poly,text,badge}=kit(g);
      const {az,el,axes,forces,ghost,zoom}=opts;
      const small=W<520;
      g.lineCap='round';g.lineJoin='round';
      backdrop(g,W,H,s,el,s.camera==='cockpit');
      if(s.camera==='cockpit')return;
      const {project,scale}=MPAirframe.camera(s,W,H,az,el);
      const target=zoom?(s.type==='pitch'||s.type==='yaw'||s.inspector==='tail'?[0,-3.78,.5]:[(s.x<0?-1:1)*3.58,-.54,-.05]):null;
      const origin=target?project(target):[0,0],factor=target?2.45:1;
      function P(v,body=true){
        const q=project(v,body);
        return target?[(q[0]-origin[0])*factor+W*.5,(q[1]-origin[1])*factor+H*.5,q[2]]:q;
      }
      const at=(v,body=true)=>P(v,body).slice(0,2);
      const ratio=Math.min(2.35,1450/W);
      paint(s,P,Math.round(W*ratio),Math.round(H*ratio),ratio);
      g.drawImage(layer,0,0,W,H);
      const label=(t,p,c)=>badge(t,p[0],p[1],c,W,H);
      const cg=at([0,0,0]);
      const active=s.type==='roll'?0:s.type==='pitch'?1:s.type==='yaw'?2:-1;
      if(axes&&!target){
        const names=['Podélná','Příčná','Svislá'],units=[[0,1,0],[1,0,0],[0,0,1]];
        const sizes=[[-4.8,4.35],[-5.46,5.46],[-2.25,2.4]];
        for(const i of [0,1,2].sort((a,b)=>(a===active)-(b===active))){
          const U=units[i],from=at(U.map(t=>t*sizes[i][0])),to=at(U.map(t=>t*sizes[i][1]));
          const dx=to[0]-from[0],dy=to[1]-from[1],l=Math.hypot(dx,dy);
          const primary=active<0||active===i;
          if(l<35){
            if(primary){circle(...cg,11,axisC[i],true);label(names[i],[cg[0]+52,cg[1]+24],axisC[i])}
            continue;
          }
          line(from,to,axisC[i]+(primary?'ed':'60'),primary?2:1.25,primary?[7,4]:[4,6]);
          if(primary||(!small&&Math.abs(el)<70&&Math.abs(el)>14)){
            const end=i===1&&s.phi>0?from:to;
            if(primary||active===-1)label(names[i],[end[0],end[1]-12],axisC[i]);
          }
        }
        circle(...cg,6,'#081622');circle(...cg,3,ice);
      }
      const move=(v,part)=>at(MPAirframe.hinge(v,part,s));
      const indicate=(v,part,c)=>{
        const a=at(v),b=move(v,part);
        if(ghost){circle(...a,4,'#e5f4ff99',true);line(a,b,ice,1,[3,2])}
        circle(...b,3.3,c);
      };
      for(const d of [-1,1]){
        const k=d<0?'left':'right';
        const v=[d*3.84,-.88,-.016];
        if(s.type==='roll'||s.turn){
          indicate(v,k,gold);
          if(!target&&!s.turn){
            const u=move(v,k);
            const y=u[1]+(el>=0?1:-1)*(small?23:31);
            const p=[u[0],y];
            line(u,p,gold,1);
            label((d<0?'L  ':'P  ')+angle(s[k]),p,gold);
          }
        }
        if(forces&&(s.type==='roll'||s.id==='coupling')){
          const a=[d*2.85,.1,-.03],lift=s.id==='coupling'?1-(s.coupled?d*.33*s.p:0):d<0?s.liftL:s.liftR;
          const b=[a[0],a[1],lift*1.42];
          if(Math.abs(el)<78)arrow(at(a),at(b),aqua,3);
          if(s.type==='roll')arrow(at([d*2.28,-.48,0]),at([d*2.28,-.48-1.6*(d<0?s.dragL:s.dragR),0]),coral,2.6);
        }
      }
      if(s.type==='pitch'||s.turn){
        // Keep the hinge and moving trailing edge legible even viewed edge-on.
        if(s.type==='pitch'){
          const a=[-.73,-3.95,.233],b=[-.73,-4.22,.233],c=[-.73,-4.346,.233];
          const u=at(a),v=move(b,'elev'),w=move(c,'tab');
          line(u,v,gold,target?4:2.6);line(v,w,aqua,target?4:2.6);circle(...u,2,ice);
        }
        indicate([-.69,-4.22,.233],'elev',gold);
        if(ghost){
          for(const d of [-1,1])line(at([d*.2,-4.345,.233]),at([d*1.68,-4.345,.233]),'#e4f6ffbc',1.45,[4,3]);
        }
        if(forces&&s.type==='pitch'){
          const tail=[-.84,-3.72,.23],b=[-.84,-3.72,.23-1.55*s.y];
          arrow(at(tail),at(b),coral,3);
          if(!target){
            
            const base=at([0,1.65,0]);
            const dest=at([0,1.65+2.6*cos(s.flow),2.6*sin(s.flow)+1.65*sin(s.theta)],false);
            arrow(base,dest,aqua,2.5);
            line(base,at([0,4.25,0]),gold,1.6,[5,3]);
          }
        }
      }
      if(s.type==='yaw'||s.id==='adverse'||s.turn){
        const pin=[0,-4.077,1.18],edge=[0,-4.51,1.18];
        if(Math.abs(el)>47||target){
          if(ghost)line(at(pin),at(edge),ice,1.5,[3,2]);
          line(at(pin),move(edge,'rud'),gold,target?5:3.3);
          circle(...at(pin),2,ice);
        }
        indicate(edge,'rud',gold);
        if(forces&&(s.type==='yaw'||s.id==='adverse')){
          const a=move([0,-4.24,1.18],'rud');
          arrow(a,at([-1.9*s.p,-4.24,1.18]),coral,3);
          const b=at([0,3.4,0]);arrow(cg,b,gold,2);
          line(cg,at([0,3.65,0],false),aqua,2,[6,4]);
        }
      }
      if(forces&&s.turn&&!target){
        const L=1.52;
        const tip=at([L*Math.tan(s.phi*rad),0,L],false),up=at([0,0,L],false);
        line(tip,up,sky,1.4,[4,4]);
        arrow(cg,up,sky,2);arrow(cg,at([L*Math.tan(s.phi*rad),0,0],false),gold,2.3);
        arrow(cg,tip,aqua,3);arrow(cg,at([0,0,-L],false),coral,2.6);
      }
      if(ghost&&!target&&s.type==='roll'&&Math.abs(s.phi)>1){
        line(at([-4.9,0,0],false),at([4.9,0,0],false),'#eaf4ff91',1,[3,6]);
      }
      if(!target&&s.id==='sim'){
        const r=small?25:34,x=W-r-12,y=r+12;
        g.save();g.translate(x,y);
        circle(0,0,r+3,'#081726');circle(0,0,r,'#397eac');g.clip();
        g.save();g.rotate(-s.phi*rad);const v=s.theta*r/36;
        g.fillStyle='#956142';g.fillRect(-r,v,2*r,2*r);
        line([-r,v],[r,v],ice,1.6);
        for(let i of [-20,-10,10,20])line([-r*.28,v+i*r/36],[r*.28,v+i*r/36],ice,1);
        g.restore();circle(0,0,2,gold);
        for(const d of [-1,1])line([d*r*.17,0],[d*r*.78,0],gold,2.4);
        g.restore();
        badge('Náklon '+angle(s.phi,true)+'   ·   Příď '+angle(s.theta),W*.5,H-18,ice,W,H);
      }
      if(!target&&s.id!=='sim'){
        const motion=active===0?s.phi:active===1?s.theta:active===2?s.psi:s.phi;
        const name=active===1?'Klopení':active===2?'Vybočení':'Náklon';
        badge(name+'  '+angle(motion,active!==1),W*.5,H-18,ice,W,H);
      }
    };
  }
  return {renderer,kit,deg,angle,ice,sky,gold,aqua,coral,muted};
})();
