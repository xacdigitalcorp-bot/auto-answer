(() => {
  const $ = selector => document.querySelector(selector);
  const language = $('#language'), hang = $('#hangup-btn'), sound = new SoundEngine();
  const portrait = new PortraitRenderer($('#portrait-canvas'), $('#scare-canvas'));
  const bestKey = 'auto_answer_best_v1';
  let frameId, best = 0, phase = 'lock', deck, practice, index, mistakes, logs, start, previous, revealed, summary;
  try {
    language.value = localStorage.getItem('aa-lang') || '0';
    best = Number(localStorage.getItem(bestKey)) || 0;
  } catch {}
  const t = s => s.split('|')[language.selectedIndex] ?? s.split('|')[0];
  const put = (selector,s) => $(selector).textContent = t(s);
  const clock = i => '02:' + (47 + Math.floor(i/2));
  const title = '自動接聽|Auto Answer|自動応答';
  const dailyKey=()=>new Date(Date.now()+8*3600000).toISOString().slice(0,10).replaceAll('-','');
  const invite=/^#night=([dr])(\d{1,10})$/.exec(location.hash);
  let seed, daily, reactionStart, shareURL, showDetails=false;
  // All game deadlines and reaction measurements share a clock that freezes
  // during rotation, including feedback, the false ending and the extra call.
  let pausedAt=null, pausedTime=0, restoreSheet=false;
  const gameNow=()=>(pausedAt ?? performance.now())-pausedTime;
  function nextFrame(callback,delay=0){
    const due=gameNow()+delay;
    const handle={};
    function update(){
      const now=gameNow();
      if(pausedAt!==null || now<due)handle.id=requestAnimationFrame(update);
      else callback(now);
    }
    handle.id=requestAnimationFrame(update);
    return handle;
  }
  function cancelFrame(handle){if(handle)cancelAnimationFrame(handle.id);}
  const later=nextFrame;
  const labels = {
    '#rotate-title':'請將手機轉回直向|Turn your phone upright|スマホを縦向きにしてください',
    '#rotate-hint':'遊戲已暫停，進度會保留。|Game paused. Your progress is safe.|一時停止中です。続きから遊べます。',
    '#daily':invite?'接受挑戰 ›|Accept challenge ›|挑戦を受ける ›':'今日挑戰 ›|Daily challenge ›|今日の挑戦 ›',
    '#menu-btn span':'分享|Share|共有', '#save-btn':'存戰績圖|Save image|画像を保存',
    '#share-btn span':'轉接|Forward|転送',
    '.lock-date':'12 月 17 日　星期四|Thursday, December 17|12月17日 木曜日',
    '.noti-head b':title, '.noti-head small':'剛剛|now|たった今',
    '.notice p':'20 通視訊。留意臉、手掌和身後。|20 video calls. Watch their face, hands and what’s behind them.|着信は全部で20件。顔や手、背後をよく見て。',
    '.notice p+p':'光線變化、失焦都正常。看到鬼臉、掌心眼等異變才掛斷，搶按也扣一格。|Ignore blur and changes in lighting. Wait for something impossible. Hang up too soon and you lose a signal bar.|明るさの変化やピンぼけは気にしないで。異変が起きる前に切るとミスになるよ。',
    '.notice>small':'失誤 3 次或接通偽人就結束。|You lose if you make 3 mistakes or answer an impostor.|3回ミスするか、偽物の電話に出たら終了。',
    '#start-btn':'開始接聽|Start playing|ゲームを始める', '#practice':'先練習辨識 ›|Practice first ›|見分け方を練習 ›',
    '.hangup-label':'掛斷|Hang up|切る', '.control-sub':'真人不用按，偽人請掛斷|Real person? Just wait. Impostor? Hang up.|本物ならそのまま。偽物なら切って。',
    '.log-section-title':'最近通話|Recent calls|着信履歴',
    '#sheet-title':'分享戰績|Share results|戦績を共有', '#close-sheet':'取消|Cancel|キャンセル',
    '#copy-btn':'複製戰績|Copy results|戦績をコピー', '#retry-btn span':'重撥|Redial|リダイヤル'
  };
  function localize() {
    document.documentElement.lang = ['zh-Hant','en','ja'][language.selectedIndex];
    document.title = t(title)+' · 02:47';
    Object.entries(labels).forEach(([key,value])=>put(key,value));
    hang.setAttribute('aria-label',t(labels['.hangup-label']));
    $('#mute-btn').title = t('切換音效|Toggle sound|サウンドのオン・オフ');
    $('#mute-btn').setAttribute('aria-label',$('#mute-btn').title);
    $('#best-record').hidden = !best;
    $('#best-record').textContent = t('最高紀錄|Best|最高記録')+' '+best+' / 20';
    document.querySelectorAll('.stat-key').forEach((el,i)=> el.textContent=t(['存活通數|Correct calls|正解数','識破偽人|Blocked|撃退数','失誤次數|Mistakes|ミス'][i]));
    for(const [id,label] of [['share','轉接挑戰連結給朋友|Send a friend this challenge|友達に挑戦リンクを送る'],['copy','複製通話戰績|Copy your results|戦績をコピー'],['retry','重撥，再玩一輪|Play again|もう一度遊ぶ']]){
      const btn=$('#'+id+'-btn');
      btn.title=t(label);btn.setAttribute('aria-label',btn.title);
    }
    signal();
    if (phase==='result') results();
  }
  function signal() {
    const bars = $('#signal-bars');
    bars.querySelectorAll('i').forEach((bar,i)=>bar.classList.toggle('on', i<3-(mistakes||0)));
    bars.classList.toggle('low',mistakes>=2);
    bars.title=t('剩餘訊號|Signal|電波')+' '+(3-(mistakes||0))+'/3';
    bars.setAttribute('aria-label',bars.title);
  }
  function screen(name) {
    $('#app').dataset.state=name;
    document.querySelectorAll('.screen').forEach(el=>el.hidden=el.id!=='screen-'+name);
    $('#call-counter').hidden=name!=='call';
  }
  function run(training, mode='random') {
    if (!['lock','result'].includes(phase)) return;
    sound.unlock();
    practice=training;
    if(mode!=='retry'){
      daily=mode==='challenge' && (!invite || invite[1]==='d');
      seed=mode==='challenge' && invite ? invite[2] : daily ? dailyKey() : String(Math.floor(Math.random()*4294967296));
    }
    deck=buildNightDeck(training,training?undefined:seed);
    index=mistakes=0; logs=[];
    signal();
    begin();
  }
  function home() {
    phase='lock';
    localize();
    screen('lock');
  }
  async function begin() {
    if (index===deck.length) return practice ? home() : finish();
    phase='loading';
    const c=deck[index];
    hang.disabled=true;
    put('#countdown-status','連線中…|Connecting…|接続中…');
    put('#start-btn','連線中…|Connecting…|接続中…');
    put('#retry-btn span','連線中…|Connecting…|接続中…');
    try { await Promise.all([portrait.ready(c),sound.ready]); }
    catch {
      home();
      put('#start-btn','圖片載入失敗，點此重試|Can’t load image. Tap to retry.|画像を読み込めません。再試行');
      return;
    }
    if (deck[index+1]) portrait.ready(deck[index+1]).catch(()=>{});
    screen('call');
    $('#clock-text').textContent=clock(index);
    $('#call-counter').textContent=String(index+1).padStart(2,'0')+' / '+deck.length;
    const person=contacts[c.id];
    put('#caller-name',person[0]); put('#caller-location',person[1]);
    $('#caller-number').textContent='09•• ••• '+String((103+c.id*47)%1000).padStart(3,'0');
    put('#caller-tag',practice?'辨識練習|Practice|練習':'視訊來電|Incoming video call|ビデオ通話の着信');
    const past=logs.find(entry=>entry.id===c.id);
    const memory=past?.status==='ok'?'剛才接電話的是你嗎？|Was that you who picked up earlier?|さっき電話に出たの、あなた？':'你剛才為什麼掛我電話？|Why did you hang up on me?|さっきどうして切ったの？';
    put('#transcript-text',practice?'先看眼睛和嘴巴，等一等。|Watch their eyes and mouth. Don’t tap yet.|目と口に注目。まだ切らないで。':c.callback?memory:person[2]);
    $('#feedback-toast').hidden=true;
    $('#intrusion').hidden=true;
    put('#countdown-status','自動接聽倒數|Answering in|自動応答まで');
    $('#live-transcript').hidden=false;
    $('.lower').classList.remove('resolved');
    hang.disabled=false;
    phase='ringing';revealed=false;reactionStart=null;
    hang.focus({preventScroll:true});
    if (pausedAt===null && !document.hidden) sound.startRing(c.duration<3.4,c.id,c.quiet);
    start=previous=gameNow();
    if(pausedAt===null)frame(start);
    else frameId=nextFrame(frame);
  }
  function frame(now) {
    if (phase!=='ringing') return;
    const c=deck[index];
    // Allow a full reaction window after a suspended tab or a dropped frame.
    start+=Math.max(0,now-previous-150);
    previous=now;
    const elapsed=(now-start)/1000;
    const hold=practice && c.fake && elapsed>=c.reveal;
    const left=Math.max(0,c.duration-elapsed);
    if(!practice) {
      const during=elapsed>.35 && elapsed<1.5;
      if(index===7) $('#clock-text').textContent=clock(during?0:index);
      $('#app').classList.toggle('drain',index===12 && during);
      $('#app').classList.toggle('camera',index===19);
      if(index===16 || index===19) {
        $('#intrusion').hidden=!during;
        if(during) put('#intrusion',index===16?'我　·　不要再接了。　已讀|Me · Stop answering.　Read|自分 · もう出ないで。既読':'●　前置鏡頭使用中|● Front camera active|● インカメラ使用中');
      }
    }
    if (!revealed && elapsed>=c.reveal && (!c.late || left<=1)) {
      revealed=true;
      reactionStart=gameNow();
      const words=contacts[c.id];
      const line=c.variant==='bg'?'我後面有聲音嗎？|Can you hear that behind me?|後ろの音、聞こえる？':
        c.variant==='hand'?'看得清楚嗎？|Can you see this?|これ、見える？':
        c.callback && c.fake?'我這次有記得眨眼。|I remembered to blink this time.|今度はまばたきしたよ。':words[4];
      put('#transcript-text',c.fake && !c.brief && (practice || index<5 || c.callback || (c.variant!=='x' && c.kind<6))?line:words[3]);
      if (c.fake) {
        if (practice) {
          put('#transcript-text',clues[c.kind]);
          put('#countdown-status','偽人！請按下方掛斷|It’s an impostor! Hang up!|偽物だ！ 今すぐ切って！');
        }
      } else if (practice) put('#transcript-text','臉沒有變，讓它接通。|Nothing’s wrong. Let it ring.|異変はないね。そのまま待って。');
    }
    $('#countdown-num').textContent=hold?'':(Math.ceil(left*10)/10).toFixed(1)+'s';
    $('#countdown-fill').style.width=(hold?50:left/c.duration*100)+'%';
    $('.countdown-box').classList.toggle('urgent',hold||left<=1);
    const age=elapsed-c.reveal;
    const transition=c.kind>=11 ? (c.late || c.brief ? .29 : .48) : c.late ? .14 : c.brief ? .13 : (c.variant==='x'||c.kind>=6) ? .34 : .28;
    const fadeBack=c.brief ? (c.brief-age)/(c.kind>=11 ? .18 : .12) : 1;
    const change=c.fake && revealed ? Math.max(0,Math.min(1,age/transition,fadeBack)) : 0;
    sound.followTraffic(c.light,elapsed);
    portrait.draw(c,elapsed,change);
    if (!hold && left<=0) return resolve(false);
    frameId=nextFrame(frame);
  }
  function resolve(rejected) {
    if (pausedAt!==null || phase!=='ringing') return;
    const c=deck[index];
    if (practice && rejected && !(c.fake && revealed)) {
      put('#transcript-text','還沒出現破綻，先等一等。|Nothing strange yet. Keep watching.|まだ異変はないよ。よく見て。');
      return;
    }
    cancelFrame(frameId);
    phase='feedback';hang.disabled=true;
    $('#intrusion').hidden=true;
    $('#app').classList.remove('drain','camera');
    const status=rejected && !revealed?'early':c.fake?(rejected?'blocked':'fatal'):(rejected?'mistake':'ok');
    const reaction=status==='blocked' && reactionStart!==null ? Math.max(1,Math.round(gameNow()-reactionStart)) : null;
    logs.push({...c,status,reaction});
    if (status==='fatal') {
      sound.playScare();
      $('#jumpscare-overlay').hidden=false;
      put('#scare-status','通話中 00:01|Connected 00:01|通話中 00:01');
      put('#scare-line',['現在看得見你了。|I see you now.|見えたよ。','你也在看我嗎？|Can you see me too?|君にも見える？','笑一個。|Smile for me.|笑って。','換我用你的嘴了。|Mind if I borrow your mouth?|その口、借りるね。','下一個換你站後面。|Next time, you’re the one behind me.|次はあなたが後ろに立つ番だよ。','我看見你了。|I see you.|見つけた。','你眼睛裡有我。|I can see myself in your eyes.|目に私が映ってる。','幫我扶一下臉。|Hold my face in place.|顔、押さえてて。','你臉上也有。|It’s on your face, too.|そっちの顔にもあるよ。','還有一雙在看你。|Another pair is watching you.|もう一組の目も見てるよ。','剛才說話的不是我。|That wasn’t me talking.|今しゃべったの、私じゃないよ。','你在跟哪個我說話？|Which one of me are you talking to?|どっちの私と話してるの？','別出聲。|Don’t make a sound.|声を出さないで。'][c.kind]);
      const since=gameNow();
      function scare(now) {
        portrait.draw(c,(now-since)/1000,1,true);
        if (now-since<1250) nextFrame(scare);
        else { $('#jumpscare-overlay').hidden=true;finish(); }
      }
      nextFrame(scare);return;
    }
    const penalty=status==='mistake'||status==='early';
    if (penalty) {
      mistakes++;
      signal();
    }
    if (penalty && !c.quiet) sound.playHangup(false);
    else sound.stopRing();
    const feedback=$('#feedback-toast');
    feedback.hidden=!penalty;
    feedback.className='feedback-toast warn';
    feedback.textContent=penalty?t(status==='early'?'太早掛斷，訊號 −1|Too soon. Signal −1|切るのが早すぎた。電波 −1':'誤掛真人，訊號 −1|That was a real person. Signal −1|本物だった。電波 −1'):'';
    $('#live-transcript').hidden=true;
    $('.lower').classList.add('resolved');
    $('#countdown-num').textContent='';
    $('.countdown-box').classList.remove('urgent');
    put('#countdown-status',rejected?'已掛斷|Call ended|通話終了':'通話中 00:01|Connected 00:01|通話中 00:01');
    const advance=()=>{index++;if(mistakes>=3) finish();else begin();};
    if(status==='blocked' && c.shock) {
      // The score is already recorded. Use only the existing 900 ms gap.
      const overlay=$('#jumpscare-overlay'), caption=$('.scare-caption');
      const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      const since=gameNow();
      caption.hidden=true;
      overlay.hidden=false;
      if(!c.quiet && !reduced) sound.playLunge();
      function lunge(now) {
        const ms=Math.max(0,now-since);
        if(ms>=380) {
          overlay.hidden=true;
          caption.hidden=false;
          overlay.style.opacity='';
          later(advance,Math.max(0,900-ms));
          return;
        }
        overlay.style.opacity=String(Math.min(1,(380-ms)/130));
        portrait.draw(c,reduced ? 0 : ms/1000,1,true,true);
        nextFrame(lunge);
      }
      lunge(since);
    } else if(status==='blocked' && c.reconnect) {
      later(()=>{
        phase='reconnect';
        sound.startRing(false,c.id,true);
        $('#jumpscare-overlay').hidden=false;
        put('#scare-status','連線已恢復|Reconnected|再接続しました');
        put('#scare-line','我還沒講完。|I wasn’t finished.|まだ話してるよ。');
        const since=gameNow();
        function returnCall(now) {
          portrait.draw(c,(now-since)/1000,1,true);
          if(now-since<1280) nextFrame(returnCall);
          else {$('#jumpscare-overlay').hidden=true;sound.stopRing();advance();}
        }
        nextFrame(returnCall);
      },920);
    } else if (mistakes<3 && c.falseEnd) {
      later(()=>falseEnding(advance),720);
    } else if (status==='blocked' && c.delay) {
      // The result is final even while the camera continues streaming.
      const since=gameNow();
      function linger(now) {
        const elapsed=(now-since)/1000;
        portrait.draw(c,c.reveal+.4+elapsed,1);
        if(elapsed<1.85) nextFrame(linger);
        else advance();
      }
      nextFrame(linger);
    } else later(advance,practice?1250:900);
  }
  function falseEnding(advance) {
    phase='interlude';
    const panel=$('#aftercall');
    put('#false-time','05:47');
    put('#false-title','你撐過了這一晚|You survived the night|朝まで生き延びた');
    put('#false-message','「你確定天亮了？」|“Are you sure it’s morning?”|「本当に朝だと思う？」');
    panel.hidden=false;
    later(()=>{
      panel.hidden=true;
      advance();
    },2200);
  }
  function finish() {
    phase='ending';sound.stopRing();
    best=Math.max(best,logs.filter(c=>['ok','blocked'].includes(c.status)).length);
    try {localStorage.setItem(bestKey,best);} catch {}
    const last=logs.at(-1);
    const ending=last.status==='fatal'?'fatal':mistakes>=3?'lost':mistakes?'survived':'perfect';
    const stories={
      perfect:['05:47','自動接聽已關閉|Auto answer off|自動応答オフ','20 通來電已處理。\n現在可以安心睡了。|That’s all 20 calls.\nYou can sleep now.|20件の着信に対応しました。\nもう眠っても大丈夫です。'],
      survived:['05:47','天亮了|Daybreak|夜明け','未讀訊息\n「昨晚你掛掉以後，是誰替你接的？」|Unread message\n“Who picked up after you hung up last night?”|未読メッセージ\n「昨日切った後、代わりに誰が出たの？」'],
      lost:['SOS','沒有服務|No service|圏外','3 通未接來電\n「我們都在你門外。你聽得到嗎？」|3 missed calls\n“We’re all outside your door. Can you hear us?”|不在着信 3件\n「みんなドアの前にいるよ。聞こえる？」'],
      fatal:['00:02','鏡頭已切換|Camera switched|カメラが切り替わりました','正在分享前鏡頭\n「你的臉，借我打下一通。」|Front camera is live\n“Let me wear your face for the next call.”|インカメラの映像を共有中\n「次の電話に、君の顔を貸して。」']
    };
    const panel=$('#screen-ending');
    panel.dataset.ending=ending;
    panel.style.setProperty('--last-face','url("assets/'+last.id+'-x.webp")');
    const [time,headline,message]=stories[ending];
    put('#ending-time',time);put('#ending-title',headline);put('#ending-message',message);
    const faces=$('#ending-faces');
    faces.replaceChildren();
    if (mistakes && ending!=='fatal') {
      const missed=logs.filter(c=>c.status==='mistake'||c.status==='early');
      for (const c of ending==='lost'?missed:missed.slice(-1)) {
        const img=new Image();
        img.src='assets/'+c.id+'.webp';img.alt=t(contacts[c.id][0]);
        img.style.setProperty('--delay',(.25+faces.childElementCount*.22)+'s');
        faces.append(img);
      }
    }
    put('#ending-skip','查看戰績 ›|View results ›|戦績を見る ›');
    screen('ending');
    const chime=later(()=>{
      if (ending==='fatal') sound.playAnomalyCue(last.kind%4);
      else if (ending==='lost') sound.playHangup(false);
      else sound.playAnswerSafe();
    },1050);
    const perfect=ending==='perfect';
    $('#ending-skip').hidden=perfect;
    const timer=later(perfect?extraCall:showLog,perfect?3000:4300);
    function extraCall() {
      phase='extra';
      screen('extra');
      const answer=$('#answer-extra'),face=$('#extra-face');
      face.classList.remove('taken');
      face.replaceChildren();
      face.setAttribute('aria-hidden','true');
      put('#extra-name','我|Me|自分');
      put('#extra-source','本機號碼|My number|自分の番号');
      put('#extra-line','自動接聽已停用|Auto answer disabled|自動応答はオフです');
      put('#answer-extra','接聽|Answer|応答');
      answer.hidden=false;
      sound.startRing(false,-1);
      const timeout=later(()=>settle(false),6500);
      answer.onclick=()=>settle(true);
      function settle(pickedUp) {
        if(phase!=='extra')return;
        cancelFrame(timeout);
        phase='ending';
        answer.hidden=true;
        sound.stopRing();
        if(pickedUp) {
          // The local number calls itself. No camera, avatar or caller likeness.
          let parent=face;
          for(let depth=0;depth<5;depth++){
            const layer=document.createElement('div');
            layer.className='phone-echo';
            layer.style.animationDelay=(depth*.23)+'s';
            const name=document.createElement('strong'), button=document.createElement('span');
            name.textContent=t('我|Me|自分');
            button.textContent=t('接聽|Answer|応答');
            layer.append(name,button);
            parent.append(layer);
            parent=layer;
          }
          face.classList.add('taken');
          sound.playAnomalyCue(0);
          put('#extra-source','通話中 00:01|Connected 00:01|通話中 00:01');
          put('#extra-line','「謝謝。下一輪，換我接。」|“Thanks. I’ll answer next time.”|「ありがとう。次はこっちで出るね。」');
        } else {
          sound.playHangup(false);
          put('#extra-source','未接來電|Missed call|不在着信');
          put('#extra-line','收到自己的語音留言\n「你終於學會不接了。」|Voicemail from yourself\n“You finally learned to let it ring.”|自分からの留守電\n「やっと出なくなったね。」');
        }
        later(showLog,2600);
      }
    }
    function showLog() {
      if (phase!=='ending') return;
      cancelFrame(timer);cancelFrame(chime);
      showDetails=false;phase='result';screen('result');localize();
      $('#result-card').scrollTop=0;
      const ghost=$('#score-ghost');
      ghost.style.setProperty('--source','url("assets/'+(last.id%8)+'-rush.webp")');
      ghost.classList.toggle('looped',perfect);
      ghost.classList.toggle('haunted',ending==='fatal'||perfect||Number(seed)%4===0);
    }
    $('#ending-skip').onclick=showLog;
  }
  function results() {
    const last=logs.at(-1), lost=mistakes>=3, won=!lost && last.status!=='fatal';
    const blocked=logs.filter(c=>c.status==='blocked').length;
    const survived=blocked+logs.filter(c=>c.status==='ok').length;
    const rank=won?(mistakes?'A':'S'):survived>=14?'B':survived>=7?'C':'F';
    $('#result-time').textContent=clock(index)+' · '+t(title);
    put('#result-title',won?'你撐過了這一晚|You survived the night|朝まで生き延びた':lost?'訊號中斷|Signal lost|圏外':'你接通了偽人|You picked up. It wasn’t human.|偽物の電話に出てしまった');
    $('#result-rank').textContent=rank;$('#result-rank').className='result-rank '+rank;
    $('#result-cause').textContent=won?t('20 通來電已結束。|You made it through all 20 calls.|20件すべて乗り切った。'):lost?t('失誤 3 次。|You made three mistakes.|3回ミスして電波が途切れた。'):t(contacts[last.id][0])+' · '+t(clues[last.kind]);
    $('#stat-survived').textContent=survived+' / 20';
    $('#stat-blocked').textContent=blocked;$('#stat-mistakes').textContent=mistakes;
    const badges={early:'太早 −1|Too soon −1|早すぎ −1',blocked:'已掛斷偽人|Blocked|撃退',ok:'安全接通|Safe|本物',fatal:'接通偽人|Impostor|偽物',mistake:'誤掛 −1|Wrong call −1|ミス −1'};
    $('#call-log-list').innerHTML=logs.map((c,i)=>'<li class="call-log-item '+c.status+'"><div><span class="log-name">'+clock(i)+' '+t(contacts[c.id][0])+'</span><span class="log-sub">'+(c.fake&&c.late&&c.status!=='early'?t('紅秒異變 · |Last second · |残り1秒 · '):'')+t(c.status==='early'?'尚未看到破綻|You hung up too soon|異変が出る前に切った':c.fake?clues[c.kind]:contacts[c.id][3])+'</span></div><span class="log-badge '+c.status+'">'+t(badges[c.status])+'</span></li>').reverse().join('');
    $('#score-caption').textContent=t('本機最佳|Personal best|自己ベスト')+'   '+best+' / 20';
    put('#score-note','點擊查看通話明細|Tap for call history|タップして着信履歴を見る');
    const fastest=Math.min(...logs.map(c=>c.reaction??Infinity));
    const fast=Number.isFinite(fastest)?fastest+' ms':'—';
    const mode=daily?t('每日挑戰|Daily|デイリー')+' · '+seed.slice(0,4)+'.'+seed.slice(4,6)+'.'+seed.slice(6):'#'+seed;
    const link=new URL(location.href);
    link.search='';
    link.hash='night='+(daily?'d':'r')+seed;
    const local=/^(localhost|127\.|0\.|10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.|\[::1\])/.test(link.hostname);
    shareURL=/^https?:$/.test(link.protocol)&&!local?link.href:'';
    const n=logs.length;
    const story=last.status==='fatal'
      ?t(`第 ${n} 通，電話那頭是我的聲音。|On call ${n}, I heard my own voice.|${n}件目、聞こえたのは自分の声だった。`)
      :lost?t('訊號斷了。電話還在響。|No signal. Still ringing.|圏外なのに、まだ鳴ってる。')
      :rank==='S'?t('20 通全對。第 21 通是我自己。|A perfect run. Call 21 was from me.|全問正解。21件目は自分からだった。')
      :t('我撐過了 20 通。天還沒亮。|I survived 20 calls. It’s still dark.|20件しのいだ。まだ夜は明けない。');
    const stats=[t(`辨識 ${survived}/20|${survived}/20 correct|正解 ${survived}/20`)];
    if(blocked)stats.push(t(`攔下 ${blocked} 個偽人|${blocked} blocked|偽物を${blocked}件拒否`));
    if(Number.isFinite(fastest))stats.push(t(`最快 ${fast}|Best ${fast}|最速 ${fast}`));
    summary=['☎  02:47  ──  '+t(title),story,'',stats.join(' · '),'',t('下一通，換你接。|The next call is yours.|次は、あなたの番。')].join('\n');
    const png=drawScore({t,title,rank,headline:$('#result-title').textContent,mode,logs,blocked,mistakes,survived,fast});
    $('#score-image').src=png;
    $('#score-image').alt=summary.split('\n').slice(0,2).join(' ');
    $('#save-btn').href=png;
    $('#save-btn').download='0247-'+seed+'-'+rank+'.png';

    toggleDetails(showDetails);
  }
  language.onchange=()=>{try{localStorage.setItem('aa-lang',language.value);}catch{}localize();};
  function toggleDetails(open) {
    showDetails=open;
    $('#details').hidden=!open;
    $('#result-card').hidden=open;
    const back=$('#home-btn');
    back.title=t(open?'返回戰績|Back to results|戦績に戻る':'回首頁|Home|ホームに戻る');
    back.setAttribute('aria-label',back.title);
    $('#log-btn').setAttribute('aria-expanded',String(open));
    $('#details').scrollTop=0;
  }
  $('#log-btn').onclick=()=>{toggleDetails(true);$('#home-btn').focus({preventScroll:true});};
  $('#home-btn').onclick=()=>{
    if(phase!=='result')return;
    if(!showDetails)return home();
    toggleDetails(false);
    $('#log-btn').focus({preventScroll:true});
  };
  const sheet=$('#share-sheet');
  $('#menu-btn').onclick=()=>{
    put('#copy-btn',labels['#copy-btn']);
    sheet.showModal();
  };
  $('#close-sheet').onclick=()=>sheet.close();
  sheet.onclick=e=>{
    if(e.target!==sheet)return;
    const r=sheet.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close();
  };
  // Put an invitation first when following a friend's link.
  if (invite) {
    const primary=$('#start-btn'), challenge=$('#daily');
    primary.before(challenge);
    $('.modes').prepend(primary);
    $('.lock-footer').classList.add('invited');
  }
  $('#daily').onclick=()=>run(false,'challenge');
  $('#start-btn').onclick=()=>run(false);
  $('#retry-btn').onclick=()=>run(false,daily || (invite && seed===invite[2])?'retry':'random');
  $('#practice').onclick=()=>run(true);
  hang.addEventListener('pointerdown',e=>{
    if (e.isPrimary && e.button===0) resolve(true);
  });
  // Keyboard and assistive technology activate the button without a pointer.
  hang.onclick=e=>{if(e.detail===0) resolve(true);};
  window.addEventListener('keydown',e=>{
    if (pausedAt!==null||sheet.open||e.code!=='Space'||e.target.matches('select,#menu-btn,#mute-btn,#answer-extra,#practice,#daily,#copy-btn,#share-btn,#retry-btn,#home-btn,#log-btn,#ending-skip')) return;
    e.preventDefault();
    if (e.repeat) return;
    if (phase==='ringing') resolve(true);
    else if (phase==='extra') $('#answer-extra').click();
    else if (phase==='lock') run(false,invite?'challenge':'random');
  });
  function resumeSound() {
    if (pausedAt!==null || document.hidden)return;
    if (phase==='extra') sound.startRing(false,-1);
    if (phase!=='ringing') return;
    const c=deck[index];
    sound.startRing(c.duration<3.4,c.id,c.quiet);
  }
  $('#mute-btn').onclick=()=>{
    sound.setMuted(!sound.muted);
    $('#mute-btn').classList.toggle('muted',sound.muted);
    $('#mute-btn').setAttribute('aria-pressed',sound.muted);
    $('#mute-btn').blur();
    if (!sound.muted) resumeSound();
  };
  document.addEventListener('visibilitychange',()=>{
    sound.syncVolume();
    if(document.hidden) sound.stopRing();
    else resumeSound();
  });
  async function copyText(text,selector,feedback,promptLabel){
    try {await navigator.clipboard.writeText(text);put(selector,feedback);}
    catch {window.prompt(t(promptLabel),text);}
  }
  $('#copy-btn').onclick=()=>copyText(summary,'#copy-btn','已複製|Copied|コピー済み','複製戰績|Copy results|戦績をコピー');
  $('#share-btn').onclick=async()=>{
    if(!shareURL){
      window.alert(t('這是本機試玩版，還沒有公開連結。遊戲上線後就能轉接給朋友。|This local version has no public link. You can forward calls once the game is online.|ローカル版には公開リンクがありません。公開後に友達へ転送できます。'));
      return;
    }
    if(navigator.share){
      try {
        await navigator.share({title:t(title),text:summary,url:shareURL});
        return;
      } catch(e) {if(e.name==='AbortError')return;}
    }
    await copyText(shareURL,'#share-btn span','連結已複製|Link copied|リンクコピー済','複製挑戰連結|Copy challenge link|挑戦リンクをコピー');
  };
  const landscape=matchMedia('(orientation: landscape) and (pointer: coarse)');
  function fitPortrait(){
    const app=$('#app'), sideways=landscape.matches;
    const compact=!matchMedia('(pointer: coarse)').matches &&
      (innerHeight<680 || (innerWidth<560 && innerWidth>innerHeight*.65));
    app.classList.toggle('compact',compact);
    if(compact)app.style.setProperty('--fit',Math.min(innerHeight/674,innerWidth/368));
    if(sideways===(pausedAt!==null))return;
    $('#rotate-notice').hidden=!sideways;
    app.inert=sideways;
    if(sideways){
      pausedAt=performance.now();
      restoreSheet=sheet.open;
      if(restoreSheet)sheet.close();
      sound.stopRing();
      sound.ctx?.suspend().catch(()=>{});
    }else{
      pausedTime+=performance.now()-pausedAt;
      pausedAt=null;
      if(restoreSheet && phase==='result')sheet.showModal();
      sound.ctx?.resume().catch(()=>{});
      resumeSound();
    }
  }
  home();
  fitPortrait();
  landscape.addEventListener('change',fitPortrait);
  window.addEventListener('resize',fitPortrait);
})();
