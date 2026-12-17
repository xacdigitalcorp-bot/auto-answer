class PortraitRenderer {
  constructor(video, scare) {
    this.video = video;
    this.scare = scare;
    this.cache = new Map();
    this.registered = new WeakMap();
    this.transition = document.createElement('canvas');
  }

  load(id, variant) {
    const key = id + (variant ? '-'+variant : '');
    if (!this.cache.has(key)) {
      const img = new Image();
      img.src = './assets/' + key + '.webp';
      const ready = img.decode().catch(error => { this.cache.delete(key); throw error; });
      this.cache.set(key, {img, ready});
    }
    return this.cache.get(key);
  }

  ready(call) {
    return Promise.all([this.load(call.id,false).ready, call.variant && this.load(call.id,call.variant).ready,
      call.variant==='melt' && this.load(call.id,'flow').ready,
      call.fake && call.kind<6 && call.id<8 && this.load(call.id,'rush').ready]);
  }

  // Keep the caller stationary when a separately framed background appears.
  // The paths follow the outside of the hair, in 200 x 288 reference space.
  alignPortrait(call,normal,alternate) {
    if(call.variant!=='bg' && !(call.id===10 && call.variant==='decay')) return alternate;
    if(this.registered.has(alternate)) return this.registered.get(alternate);
    const frame=document.createElement('canvas');
    frame.width=normal.width;frame.height=normal.height;
    const g=frame.getContext('2d');
    if(call.variant==='bg'){
      const outlines=[
        'M87 0 Q93 38 131 64 Q161 78 157 142 L155 192 204 212',
        'M105 0 L126 53 Q154 66 156 117 L155 192 204 209',
        'M88 0 L132 43 Q156 55 159 113 L152 179 204 208',
        'M105 0 L129 59 Q157 77 155 134 L147 186 204 206',
        'M131 41 Q165 81 160 159 L151 196 204 223',
        'M133 43 Q176 85 158 147 L144 183 204 230',
        'M132 39 Q177 70 162 142 L150 174 204 225',
        'M132 32 Q163 60 160 129 L147 182 204 230',
        'M84 0 L108 70 Q154 74 157 133 L151 191 204 210',
        'M100 0 L129 58 Q171 79 160 145 L148 188 204 211',
        'M82 0 L108 54 Q157 60 161 118 L157 166 144 189 204 213',
        'M90 0 L123 57 Q157 64 166 124 L166 177 204 212',
        'M118 52 Q159 70 160 126 L160 177 204 202',
        'M116 51 Q155 79 151 133 L158 199 204 224',
        'M118 46 Q166 59 165 124 L151 178 204 208',
        'M114 38 Q162 65 156 146 L153 193 204 215'
      ];
      g.scale(frame.width/200,frame.height/288);
      g.filter='blur(4px)';
      g.fill(new Path2D(outlines[call.id]+' H210 V-10 H140 Z'));
      g.filter='none';
      g.globalCompositeOperation='source-in';
      const inset=[0,0,0,9,12,14,16,19,14,19,20,7,0,0,0,0][call.id];
      g.drawImage(alternate,inset,0,200-inset,288);
      g.globalCompositeOperation='destination-over';
      g.resetTransform();
      g.drawImage(normal,0,0);
    } else {
      // The nurse's generated crop ends above her chin. Carry the texture down
      // to the real jaw and feather it into the original neck, not a second jaw.
      g.filter='blur(3px)';
      g.fill(new Path2D('M136 184 Q256 143 374 193 L375 410 Q369 470 341 504 L303 539 Q289 552 263 550 Q237 552 222 538 L187 506 Q157 471 148 410 Z'));
      g.filter='none';
      g.globalCompositeOperation='source-atop';
      g.drawImage(alternate,0,0,506,492,0,0,506,492);
      g.drawImage(alternate,0,492,506,33,0,492,506,60);
      g.globalCompositeOperation='destination-over';
      g.drawImage(normal,0,0);
    }
    this.registered.set(alternate,frame);
    return frame;
  }

  // Soft light pools in portrait coordinates. Only the video layer is affected.
  lightScene(ctx, light, time, x, y, width, height) {
    const u=(time-light.start)/light.duration;
    if (u<=0 || u>=1) return;
    const ease=v=>Math.sin(Math.PI*Math.max(0,Math.min(1,v)))**2;
    const pulse=ease(u), across=light.reverse?1-u:u;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(width,height);
    const pool=(cx,cy,rx,ry,angle,color,opacity,mode='screen')=>{
      if(opacity<=0) return;
      ctx.save();
      ctx.translate(cx,cy);
      ctx.rotate(angle);
      ctx.scale(rx,ry);
      const falloff=ctx.createRadialGradient(0,0,0,0,0,1);
      falloff.addColorStop(0,color);
      falloff.addColorStop(.35,color+'b0');
      falloff.addColorStop(1,color+'00');
      ctx.fillStyle=falloff;
      // Let existing highlights pick up most of the light, preserving dark pupils.
      if(mode==='screen') {
        ctx.globalCompositeOperation='overlay';
        ctx.globalAlpha=opacity*1.35;
        ctx.fillRect(-1,-1,2,2);
      }
      ctx.globalAlpha=mode==='screen'?opacity*.26:opacity;
      ctx.globalCompositeOperation=mode;
      ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    };
    switch(light.type) {
      case 'traffic': {
        // The broad beam leads its warmer reflected light on the pavement.
        const px=-.54+2.08*across;
        pool(px,.49,.44,1.04,.25,'#ffe4b2',pulse*.25);
        pool(px-.34,.79,.61,.47,.16,'#f69c5d',pulse*.12);
        break;
      }
      case 'tunnel':
        pool(.49,.39,1.5,1.16,0,'#111725',pulse*.48,'multiply');
        pool(.18+.62*across,.24,.42,.68,-.3,'#ffbc72',ease((u-.36)/.61)*.19);
        break;
      case 'kitchen':
        // A dip in the existing overhead light, followed by gradual recovery.
        pool(light.sourceX,.22,1.17,.91,0,'#141a27',pulse*.43,'multiply');
        pool(light.sourceX,.18,.6,.8,0,'#ffce88',ease((u-.61)/.39)*.1);
        break;
      case 'hall':
        pool(.54,.05,1.22,1.03,0,'#111c20',pulse*.41,'multiply');
        pool(.35,.04,.82,.76,0,'#ccede6',ease((u-.6)/.4)*.12);
        break;
      case 'lamp':
        pool(.86,.41,.66,.89,-.16,'#241a18',pulse*.37,'multiply');
        break;
      case 'shadow':
        pool(-.4+1.8*across,.31,.32,1.24,.16,'#16171d',pulse*.38,'multiply');
        break;
      case 'monitor':
        pool(.48,.61,.53,.52,0,'#a6d8f5',pulse*.2);
        pool(.5,.44,.31,.13,0,'#d2edff',pulse*.09);
        break;
      case 'tv':
        pool(.32,.71,.74,.58,-.2,'#8ec8ff',ease(u/.72)*.23);
        pool(.49,.69,.72,.55,-.23,'#ffbe90',ease((u-.42)/.58)*.16);
        break;
    }
    ctx.restore();
  }

  decayMask(ctx,id,t,w,h) {
    const ramp=(a,b)=>{
      const v=Math.max(0,Math.min(1,(t-a)/(b-a)));
      return v*v*(3-2*v);
    };
    const [left,right,y]=({2:[.415,.645,.42],7:[.415,.635,.43],10:[.395,.625,.452]})[id];
    ctx.save();
    ctx.scale(w,h);
    ctx.fillStyle='rgba(0,0,0,'+ramp(.06,1)+')';
    ctx.fillRect(0,0,1,1);
    const patch=(x,y,rx,ry,strength)=>{
      ctx.save();
      ctx.translate(x,y);ctx.scale(rx,ry);
      const g=ctx.createRadialGradient(0,0,.25,0,0,1);
      g.addColorStop(0,'rgba(0,0,0,'+strength+')');g.addColorStop(1,'transparent');
      ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
    };
    for(const x of [left,right]){
      patch(x,y,.122,.064,ramp(0,.59));
      patch(x+(x===left?-.03:.03),y+.109,.132,.121,ramp(.26,.86));
    }
    ctx.restore();
  }

  behindCaller(ctx,call,layer,t,x,y,width,height) {
    const ease=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v);};
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(width/418,height/627);
    ctx.beginPath();ctx.rect(0,0,418,627);ctx.clip();
    if(call.variant==='double'){
      // Occlusion follows the foreground hairline as the double leans out.
      const edge={
        11:'M0 0 H210 L162 117 Q111 148 99 204 L76 244 57 322 56 431 0 458Z',
        14:'M0 0 H210 L151 103 Q114 126 107 172 L92 222 109 291 Q113 342 126 365 L151 410 140 442 0 473Z',
        15:'M0 0 H210 L154 171 Q111 180 107 247 L96 290 79 337 89 454 0 474Z'
      }[call.id];
      ctx.clip(new Path2D(edge));
      const remaining=(1-t)**2;
      ctx.globalAlpha=ease(t/.44);
      ctx.drawImage(layer,86*remaining,20*remaining);
    } else {
      const split=({16:311,17:301,21:298})[call.id];
      const shoulder=ease(t/.62), reach=ease((t-.12)/.88);
      ctx.globalAlpha=ease(t/.32);
      ctx.drawImage(layer,split,0,418-split,627,split+34*(1-shoulder),30*(1-shoulder),418-split,627);
      ctx.globalAlpha=ease((t-.12)/.28);
      ctx.translate(46,406);
      ctx.rotate((1-reach)*.48);
      ctx.translate(-46-34*(1-reach),-406+80*(1-reach));
      ctx.drawImage(layer,0,0,split,627,0,0,split,627);
    }
    ctx.restore();
  }

  draw(call, time, change, scare = false, lunge = false) {
    const canvas = scare ? this.scare : this.video;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const d = Math.min(2, devicePixelRatio);
    if (canvas.width !== Math.round(w*d) || canvas.height !== Math.round(h*d)) {
      canvas.width = Math.round(w*d); canvas.height = Math.round(h*d);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(d,0,0,d,0,0);
    const normal = this.load(call.id,false).img;
    const age = time-call.reveal;
    const wide = call.wide;
    const rush = scare && call.id<8 && call.kind<6;
    const close=1-Math.exp(-time*16);
    const zoom = lunge ? (rush ? 1.02+.28*close : 1.06+.68*close) : rush ? 1.03+Math.min(1,time*4)*.18 : scare ? 1.35 + Math.min(1,time*5)*.7 : 1.025 + .007*Math.sin(time*3);
    const scale = wide && !scare ? Math.min(w*1.06,h*.72)/normal.width : Math.max(Math.min(w,h*.72)/normal.width,h/normal.height)*zoom;
    const width = normal.width*scale, height = normal.height*scale;
    // One continuous exposure. Keep the caller and room on the same frame.
    const natural = wide && !scare;
    const pulse = (delay, duration) => {
      const u = (age-delay)/duration;
      return u>0 && u<1 ? Math.sin(Math.PI*u)**2 : 0;
    };
    const drift = natural ? pulse(0,1.02) - .22*pulse(.82,.58) : 0;
    const refocus = call.variant==='bg' || call.variant==='hand';
    const focus = natural && (refocus || (!call.light && call.effect==='echo')) ? pulse(0, call.late ? .16 : .38) : 0;
    const exposure = natural && !call.light && call.effect==='creep' ? pulse(.08,.94) : 0;
    canvas.style.filter = focus ? 'blur('+(1.6*focus)+'px)' :
      exposure ? 'brightness('+(1-.19*exposure)+')' : 'none';
    const x = (w-width)/2 + Math.sin(time*2+call.id)*2 +
      drift * Math.min(6,w*.016) * (call.id%2 ? 1 : -1);
    const centerY=(h-height)*(wide && !scare ? .56 : .48) - (scare ? 0 : h*.02);
    // Keep raised palms clear of captions on short devices.
    const y = (wide && !scare ? Math.min(centerY,h*.695-height*.80) : centerY) + Math.cos(time*3)*2 + drift*(call.effect==='cut'?10:4);
    ctx.fillStyle = '#080a0c';ctx.fillRect(0,0,w,h);
    const paint = img => {
      if(y>0) ctx.drawImage(img,0,0,img.width,2,x,0,width,y+1);
      ctx.drawImage(img,x,y,width,height);
      // Continue the shadow below the camera framing into the control area.
      if (height+y<h) ctx.drawImage(img,0,img.height-2,img.width,2,x,y+height-1,width,h-height-y+1);
    };
    const finishFrame=()=>{
      if (!scare && call.light) this.lightScene(ctx,call.light,time,x,y,width,height);
    };
    if (change<=0) { paint(normal); return finishFrame(); }
    const source = this.load(call.id,rush?'rush':call.variant).img;
    const altered = rush ? source : this.alignPortrait(call,normal,source);
    if(call.variant==='double'||call.variant==='cover'){
      paint(normal);
      this.behindCaller(ctx,call,altered,scare?1:change,x,y,width,height);
      return finishFrame();
    }
    if (change>=1 || scare) { paint(altered); return finishFrame(); }

    paint(normal);
    // A soft local reveal leaves the room and framing stable. Work at source
    // resolution so the extra surface stays small on high-DPI phones.
    const layer=this.transition;
    const sw=altered.width, sh=altered.height;
    if(layer.width!==sw || layer.height!==sh) {
      layer.width=sw;layer.height=sh;
    }
    const mask=layer.getContext('2d');
    mask.clearRect(0,0,sw,sh);
    if(call.variant==='melt'){
      // Each atlas holds twelve registered in-between poses, in source pixels.
      // Replay the same path backwards when a brief anomaly subsides.
      const atlas=this.load(call.id,'flow').img;
      const pos=13*change, first=Math.floor(pos);
      const pose=n=>{
        if(n===0 || n===13) mask.drawImage(n===0?normal:altered,0,0);
        else {
          mask.drawImage(normal,0,0);
          mask.drawImage(atlas,(n-1)%4*320,Math.floor((n-1)/4)*336,320,336,96,208,320,336);
        }
      };
      pose(first);
      mask.globalAlpha=pos-first;
      if(first+1===13) pose(13);
      else mask.drawImage(atlas,first%4*320,Math.floor(first/4)*336,320,336,96,208,320,336);
      mask.globalAlpha=1;
      paint(layer);
      return finishFrame();
    }
    mask.drawImage(altered,0,0);
    mask.save();
    mask.globalCompositeOperation='destination-in';
    if (call.variant==='slit') {
      mask.fillStyle='rgba(0,0,0,'+change*change*(3-2*change)+')';
    } else if(call.variant==='decay') {
      const alpha=this.decayLayer ??= document.createElement('canvas');
      if(alpha.width!==sw || alpha.height!==sh){alpha.width=sw;alpha.height=sh;}
      const a=alpha.getContext('2d');
      a.clearRect(0,0,sw,sh);
      this.decayMask(a,call.id,change,sw,sh);
      mask.drawImage(alpha,0,0);
    } else if(call.kind===9 || call.kind===10) {
      // Reveal the extra eyelids or lips from their own centre line.
      const cy=[289,410,290,427,300,433][call.id-24];
      const height=(call.kind===9?35:49)*change;
      const fade=mask.createLinearGradient(0,cy-height,0,cy+height);
      fade.addColorStop(0,'transparent');fade.addColorStop(.24,'black');
      fade.addColorStop(.76,'black');fade.addColorStop(1,'transparent');
      mask.fillStyle=fade;
    } else if (call.variant==='x') {
      const cy=[.46,.38,.61,.55][call.kind]*sh;
      const extent=Math.hypot(sw/2,Math.max(cy,sh-cy));
      const r=change*(extent+sw*.3);
      const fade=mask.createRadialGradient(sw/2,cy,Math.max(0,r-sw*.3),sw/2,cy,r);
      fade.addColorStop(0,'black');fade.addColorStop(1,'transparent');
      mask.fillStyle=fade;
    } else {
      // Switch focus quickly at peak blur rather than showing two faces.
      const u=Math.min(1,Math.max(0,(change-.3)/.4));
      mask.fillStyle='rgba(0,0,0,'+u*u*(3-2*u)+')';
    }
    if(call.variant!=='decay') mask.fillRect(0,0,sw,sh);
    mask.restore();
    paint(layer);
    finishFrame();
  }
}
