// Body axes: x starboard, y forward, z up. Positive commands: right, aft, right.
const MPFlight = (() => {
  const rad=Math.PI/180, sin=a=>Math.sin(a*rad), cos=a=>Math.cos(a*rad);
  const clamp=(x,a=-1,b=1)=>Math.max(a,Math.min(x,b));
  const mix=(a,b,f)=>a+(b-a)*f;
  const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
  const turns=['balanced','slip','skid','phases'];
  const roll=['roll','ailerons','diff','adverse'];
  const yaw=['yaw','rudder','coupling'];
  const pitch=['pitch','elevator','trim'];
  const views={back:[0,12],front:[180,10],side:[-90,4],top:[0,90],oblique:[-26,28],cockpit:[0,0]};
  function initial(id){
    const type=turns.includes(id)?'turn':roll.includes(id)?'roll':pitch.includes(id)?'pitch':yaw.includes(id)?'yaw':'sim';
    return {id,type,x:0,y:0,p:0,t:0,bank:30,dir:1,v:95,diff:id!=='ailerons'&&id!=='adverse',
      inspector:"flight",anti:true,coupled:true,time:0,phi:0,theta:0,heading:0,coord:0,rate:0,travel:0,auto:false,
      camera:id==='adverse'?'top':id==='coupling'?'oblique':type==='yaw'?'top':type==='pitch'?'side':type==='turn'?'back':'oblique',
      ...({slip:{p:-.56},skid:{p:.56},trim:{y:.52},diff:{x:.8},adverse:{x:.62},coupling:{p:.5},
        ailerons:{x:.6},elevator:{y:.6},rudder:{p:.6}}[id]||{})};
  }
  function example(s,f){
    const wave=Math.sin(2*Math.PI*f);
    const {type,id}=s;
    s.time=f;
    if(type==='turn'){
      if(id==='phases')return;
      if(id==='balanced'){s.bank=30+20*wave;s.p=0}
      else s.p=s.dir*(id==='slip'?-1:1)*(.5+.48*wave);
    }else if(type==='sim'){
      // Coordinated entry, hold, exit. Same control schedule as the phases lesson.
      s.phi=0;s.theta=0;s.rate=0;s.t=0;s.coord=0;
    }else if(id==='trim'){s.y=.52;s.t=.5*(1-cos(f*360));}
    else if(id==='adverse'){s.x=.75*wave;s.p=s.x*(s.diff?.21:.50)*smooth((f-.25)*6)}
    else if(type==='roll')s.x=wave;
    else if(type==='pitch')s.y=wave;
    else s.p=wave;
  }
  // Steady, coordinated, level flight. TAS in kt, SI internally.
  function reference(phi,v){
    const speed=v*1852/3600,tan=sin(phi)/cos(phi),n=1/cos(phi);
    return {n,vs:Math.sqrt(n),radius:Math.abs(tan)<1e-5?Infinity:speed*speed/(9.80665*Math.abs(tan)),
      omega:9.80665*tan/speed/rad};
  }
  function schedule(f,bank,dir){
    const a=clamp(f/.3,0,1),b=clamp((f-.7)/.3,0,1);
    const phi=dir*bank*(smooth(a)-smooth(b));
    // Normalize to the maximum selectable bank so full input stays within the stops.
    const x=dir*bank/60*(4*a*(1-a)-4*b*(1-b));
    return {phi,x,phase:f<.3?'Uvedení':f<=.7?'Ustálená zatáčka':f<1?'Vybrání':'Přímý let'};
  }
  function integrate(s,dt){
    if(s.type!=='sim'||s.auto)return;
    const eff=s.v/95;
    const rollRate=eff*(s.x*34+s.p*5);
    s.rate=mix(s.rate,rollRate,1-Math.exp(-dt*5));
    s.phi=clamp(s.phi+s.rate*dt,-60,60);
    if(Math.abs(s.phi)===60&&s.rate*s.phi>0)s.rate=0;
    const need=(reference(s.phi,s.v).n-1)*.46;
    s.theta=mix(s.theta,clamp((s.y+.5*s.t-need)*22,-24,24),1-Math.exp(-dt*1.6));
    s.coord=mix(s.coord,s.p-s.x*(s.diff?.21:.50),1-Math.exp(-dt*4));
    s.heading+=(reference(s.phi,s.v).omega+2*s.coord)*dt;
  }
  function solve(s){
    const {id,type,v,diff,t,dir,bank}=s;
    let {x,y,p,phi,theta,heading,rate}=s,psi=0,err=0,phase='',ball=0;
    const adverse=diff?.21:.50;
    if(id==='phases'||(type==='sim'&&s.auto)){
      const a=schedule(s.time,bank,dir);phi=a.phi;x=a.x;phase=a.phase;rate=x*60*1.5/(.3*16);
      p=x*adverse;y=.46*(reference(phi,v).n-1);theta=7*y;
      // Integrate on a fixed time grid so the course never reverses near roll-out.
      heading=0;
      let previous=0;
      const end=100*s.time;
      for(let i=1;i<=Math.ceil(end);i++){
        const next=reference(schedule(i/100,bank,dir).phi,v).omega;
        const fraction=Math.min(1,end-i+1);
        heading+=mix(previous,next,.5*fraction)*fraction*.16;
        previous=next;
      }
    }else if(type==='turn'){
      phi=dir*bank;err=p;y=.46*(reference(phi,v).n-1);theta=7*y;psi=err*13;
    }else if(type==='roll'){
      phi=x*32;
      if(id==='diff'||id==='adverse'){err=p-adverse*x;psi=err*18}
    }else if(type==='pitch'){
      theta=y*16;
    }else if(type==='yaw'){
      psi=p*23;err=p;if(id==='coupling'&&s.coupled!==false)phi=p*19;
    }else{err=s.coord;psi=err*13}
    ball=clamp(-err*1.25);
    const left=-x*(diff?(x<0?24:16):20),right=x*(diff?(x>0?24:16):20);
    const elev=y*(y>0?19:15),rud=p*30;
    // Tab angle is RELATIVE to the elevator. Gain and trim authority are illustrative.
    const tab=(s.anti?.32:0)*elev-t*12;
    const effort=(s.anti?1.32:1)*y-t;
    const ref=reference(phi,v),turn=type==='turn'||type==='sim';
    const balance=Math.abs(err)<.04?'Koordinovaná':Math.abs(phi)<.3?'Vybočení':err*phi<0?'Skluzová':'Výkluzová';
    const flow=type==='pitch'?theta*.36:type==='sim'?theta*.52:0;
    return {...s,phi,theta,psi,rate,heading,phase,x,y,p,left,right,rud,elev,tab,effort,ref,ball,err,balance,flow,turn,
      liftL:1+.45*x,liftR:1-.45*x,dragL:.56+.19*Math.abs(x)+adverse*.50*x,dragR:.56+.19*Math.abs(x)-adverse*.50*x};
  }
  return {rad,sin,cos,clamp,mix,initial,example,integrate,reference,schedule,solve,views};
})();

