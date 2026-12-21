const MPInstruments=(()=>{
  const {sin,cos,clamp,rad}=MPFlight;
  const {kit,ice,muted,sky,gold,aqua,coral,angle,deg}=MPDraw;
  function profile(g,W,H,title,value,mode,s,ghost){
    const {line,text,circle,poly,arrow}=kit(g);
    const rud=mode==='rud',trim=mode==='trim',elev=mode==='elev';
    const narrow=W<235;
    const c=trim?aqua:gold;
    text(title,10,16,narrow?11:13,ice,'left');
    text(angle(value,rud),W-10,16,narrow?12:15,c,'right',700);
    // In a side section the nose is on the left. The rudder is a plan view, nose up.
    const cx=rud?W*.5:W*.45,cy=rud?H*.44:H*.595;
    const L=rud?H*.43:Math.min(W*.44,H*(trim?.66:.9));
    const base=trim?s.elev:0;
    const point=(d,a)=>[cx+d*(rud?sin(a):cos(a)),cy+d*(rud?cos(a):-sin(a))];
    if(rud){
      poly([[cx,26],[cx+6,cy-1],[cx-6,cy-1]],'#9bbacf');
      text('L',cx-49,cy+18,11,muted);text('P',cx+49,cy+18,11,muted);
      text('Příď ↑',cx+18,cy-12,10,muted,'left');
    }else if(trim){
      line(point(-Math.min(H*.8,W*.36),base),[cx,cy],gold,7);
    }else{
      g.fillStyle='#bad0e0';g.beginPath();g.moveTo(cx-2,cy-4);
      g.bezierCurveTo(W*.10,cy-24,W*.025,cy+5,W*.12,cy+6);
      g.quadraticCurveTo(W*.24,cy+9,cx-2,cy+4);g.closePath();g.fill();
      line([W*.10,cy],[cx,cy],'#44627b',1,[4,3]);
    }
    const a=base+value;
    if(ghost){
      line([cx,cy],point(L,base),'#7a8fa94d',7);
      line([cx,cy],point(L,base),ice,1.3,[4,4]);
    }
    const r=L*.79;
    for(let i=-30;i<=30;i+=5)line(point(r,base+i),point(r+(i%10?3:6),base+i),i===0?ice:'#7591af',1);
    g.strokeStyle=c;g.lineWidth=1.6;g.beginPath();
    for(let i=0;i<=24;i++)g.lineTo(...point(r-4,base+value*i/24));
    g.stroke();
    if(mode==='trim'&&ghost)line([cx,cy],point(L,0),'#6284a066',1,[3,4]);
    line([cx,cy],point(L,a),c,5);circle(cx,cy,5,'#132b44');circle(cx,cy,3,ice);
    circle(...point(L,a),3.7,c);
    if(Math.abs(value)>6)arrow(point(L*.55,base),point(L*.55,a),c,1.25);
    const sub=rud?'Shora':trim?'Vůči výškovce':elev?'Z boku':'Řez křídlem';
    text(sub,10,H-11,10,muted,'left',500);
  }
  function vector(g,W,H,s){
    const {line,text,arrow,circle}=kit(g);
    text('Poloha a dráha',10,16,W<210?11:13,ice,'left');
    const x=W*.16,y=H*.55,l=Math.min(W*.7,H);
    const b=a=>[x+l*cos(a),y-l*sin(a)];
    line([10,y],[W-9,y],'#8ab5cf80',1,[4,4]);
    arrow([x,y],b(s.theta),gold,2.4);arrow([x,y],b(s.flow),aqua,2.4);
    circle(x,y,3,ice);
    text('Příď',10,H-12,11,gold,'left');text('Dráha letu',W-10,H-12,11,aqua,'right');
  }
  function plan(g,W,H,s){
    const {text,arrow,line,poly}=kit(g);
    text('Dráha bez větru',10,15,W<215?11:13,ice,'left');
    const x=W*.5,y=H*.61,dir=Math.sign(s.phi)||1;
    const R=clamp(s.ref.radius*.09,36,890);
    g.beginPath();g.setLineDash([4,3]);
    for(let i=-46;i<=54;i++){
      const a=i/R;
      g.lineTo(x+dir*R*(1-Math.cos(a)),y-R*Math.sin(a));
    }
    g.strokeStyle=sky;g.lineWidth=1.6;g.stroke();g.setLineDash([]);
    arrow([x,y],[x,y-45],aqua,2);
    g.save();g.translate(x,y);g.rotate(s.psi*rad);
    arrow([0,0],[0,-36],gold,2);
    poly([[0,-24],[3,-16],[3,-6],[24,1],[24,5],[2,3],[2,14],[10,18],[10,20],[0,19],[-10,20],[-10,18],[-2,14],[-2,3],[-24,5],[-24,1],[-3,-6],[-3,-16]],ice);
    line([0,-19],[0,16],gold,2);g.restore();
    text('Příď',10,H-11,11,gold,'left');text('Rychlost',W-10,H-11,11,aqua,'right');
  }
  function ball(g,W,H,s){
    const {text,line,circle}=kit(g);
    const x=W/2,y=H*.59,w=Math.min(.38*W,135);
    const drawTube=(color,thickness)=>{
      g.lineWidth=thickness;g.strokeStyle=color;g.beginPath();
      for(let i=-100;i<=100;i++)g.lineTo(x+w*i/100,y-15*(i/100)**2);
      g.stroke();
    };
    text('Kulička',10,15,W<210?11:13,ice,'left');
    drawTube('#507290',29);drawTube('#cce0ec',24);
    for(const dir of [-1,1])line([x+dir*14,y-15],[x+dir*14,y+14],'#0a1a2c',2);
    const u=s.ball*.94,X=x+w*u,Y=y-15*u*u;
    circle(X,Y,10.5,'#0c1826');circle(X-3,Y-3,3,'#5d768f');
    text(Math.abs(s.ball)<.05?'Uprostřed':s.ball>0?'Vpravo →':'← Vlevo',x,H-14,12,Math.abs(s.ball)<.05?aqua:gold);
  }
  function details(g,W,H,s,ghost){
    const {line}=kit(g);const side=W/2;
    const draw=(name,i,...args)=>{
      g.save();g.translate(side*i,0);g.beginPath();g.rect(0,0,side,H);g.clip();
      name(g,side,H,...args);g.restore();
    };
    const part=(i,label,val,mode)=>draw(profile,i,label,val,mode,s,ghost);
    line([side,10],[side,H-10],'#2d465f');
    if(s.turn&&s.inspector==='tail'){part(0,'Výškovka',s.elev,'elev');part(1,'Směrovka',s.rud,'rud')}
    else if(s.turn&&s.inspector==='flight'){draw(ball,0,s);draw(plan,1,s)}
    else if(s.type==='roll'||s.inspector==='wings'){part(0,'Levé',s.left,'wing');part(1,'Pravé',s.right,'wing')}
    else if(s.type==='yaw'){part(0,'Směrovka',s.rud,'rud');draw(plan,1,{...s,ref:{radius:Infinity}})}
    else {part(0,'Výškovka',s.elev,'elev');if(s.id==='trim')part(1,'Ploška',s.tab,'trim');else draw(vector,1,s)}
  }
  return {details,profile};
})();
