// Draw locally so the same spoiler-free card works offline and as a PNG.
function drawScore({t,title,rank,headline,mode,logs,blocked,mistakes,survived,fast}) {
  const canvas=document.createElement('canvas');
  canvas.width=900;canvas.height=1080;
  const ctx=canvas.getContext('2d');
  const win=rank==='S'||rank==='A';
  const accent=win?'#67f6c8':'#ff675f', muted='#a6b6bf';
  const bg=ctx.createRadialGradient(690,260,20,650,245,610);
  bg.addColorStop(0,win?'#13584f':'#76212b');bg.addColorStop(1,'#0b121a');
  ctx.fillStyle=bg;ctx.fillRect(0,0,900,1080);
  const text=(str,x,y,size,color='#f8fafb',weight=600,align='left',max=790)=>{
    ctx.fillStyle=color;ctx.textAlign=align;
    ctx.font=weight+' '+size+'px Arial, "Microsoft JhengHei", sans-serif';
    ctx.fillText(str,x,y,max);
  };
  function line(x,y,w,h,color) {ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
  for(let y=0;y<1080;y+=5)line(0,y,900,1,'#ffffff06');
  text(t(title),52,83,39);
  text(mode,850,80,29,muted,500,'right',460);
  line(52,117,796,2,'#ffffff33');
  // A fading phone waveform behind the grade.
  for(let i=0;i<126;i++){
    const h=4+Math.abs(Math.sin(i*.19)*Math.cos(i*.76))*Math.exp(-Math.pow((i-94)/26,2))*310;
    line(10+i*7,332-h/2,3,h,accent+'52');
  }
  text(rank,681,420,300,accent,'italic 900','center');
  text(t('成功辨識|Correct calls|正解数'),54,218,35,muted);
  text(String(survived),48,408,192,'white',800);
  text('/ 20',survived>=10?285:174,405,61,muted);
  text(headline,52,513,52);
  text(t('最快掛斷|Fastest reaction|最速タイム'),56,599,32,muted,500,'left',286);
  text(t('識破偽人|Blocked|撃退数'),398,599,32,muted,500);
  text(t('失誤次數|Mistakes|ミス'),663,599,32,muted,500);
  text(fast,52,673,54,accent);text(blocked,398,673,54);text(mistakes,663,673,54);
  line(52,724,796,2,'#ffffff30');
  text(t('來電軌跡|Call history|着信履歴'),54,791,33);
  text(t('第 |Call |')+logs.length+t(' 通| / 20| 件目'),848,791,30,muted,500,'right');
  for(let i=0;i<20;i++){
    const status=logs[i]?.status;
    const x=53+40*i;
    const color=!status?'#273440':status==='fatal'?'#ff5059':(status==='mistake'||status==='early')?'#f8b45d':'#73dfc7';
    ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,827,32,66,8);ctx.fill();
    if(status==='fatal'||(status==='mistake'||status==='early'))text('×',x+16,871,31,'#191216',800,'center');
  }
  text(t('換你了。能撐過 20 通嗎？|Think you can survive all 20 calls?|次はあなたの番。20件乗り切れる？'),54,1001,37,'white',600,'left',635);
  text('02:47',848,1001,40,accent,700,'right');
  return canvas.toDataURL('image/png');
}
