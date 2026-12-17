// Each row pairs the same person with a normal follow-up and an impossible one.
const contacts = [
['媽媽|Mom|お母さん','新北|New Taipei|新北','還沒睡喔？|Still up?|まだ起きてる？','陽台窗戶關了嗎？|Did you close the balcony window?|ベランダの窓、閉めた？','別擦，眼淚會弄髒你。|Don’t wipe them. They’ll stain your hands.|拭かないで。手に付くと落ちないよ。'],
['外送員・陳先生|Chen · Delivery|配達員・陳','台北|Taipei|台北','宵夜到了。|Hi, I’ve got your order.|お待たせしました。お届けです。','放鞋櫃上囉。|I left it by the door.|玄関の靴箱の上に置きました。','你門沒鎖。你門沒鎖。|Your door’s unlocked. It’s unlocked.|鍵、開いてますよ。開いてますよ。'],
['室友阿凱|Kai · Roommate|ルームメイトのカイ','台北|Taipei|台北','欸，幫我開門。|Hey, can you let me in?|ねえ、ドア開けてくれる？','又忘了帶鑰匙。|Forgot my keys again.|また鍵を忘れた。','我笑得像他嗎？|Do I smile like him?|あいつみたいに笑えてる？'],
['房東阿姨|Landlady|大家さん','新北|New Taipei|新北','你那邊有漏水嗎？|Is anything leaking in your place?|そっち、水漏れしてない？','明天找人來修。|I’ll send someone tomorrow.|明日、修理の人に来てもらうね。','抬頭，我在天花板上。|Look up. I’m on the ceiling.|上を見て。天井にいるよ。'],
['姐姐|Sis|お姉ちゃん','台中|Taichung|台中','剛剛是你叫我嗎？|Did you just call my name?|今、私のこと呼んだ？','我大概聽錯了。|Must be hearing things.|聞き間違いかな。','看著中間那一隻。|Look at the eye in the middle.|真ん中の目を見て。'],
['超商店員・小宇|Yu · Store clerk|コンビニ店員・ユウ','台北|Taipei|台北','你的包裹到了。|Your package just came in.|お荷物が届いてます。','七點前要來拿喔。|Can you pick it up by seven?|7時までにお受け取りください。','裡面裝的是你的牙齒。|Your teeth are inside.|中身は君の歯だよ。'],
['同事小陳|Chen · Work|同僚・陳','台北|Taipei|台北','簡報存在哪？|Where did you save the slides?|スライド、どこに保存したっけ？','找到了！早點睡。|Found it! Good night.|あった！おやすみ。','我沒開口，是誰在說話？|I’m not talking. Who’s that?|今の声、誰？ 何も言ってないよ。'],
['大樓管理員|Security|警備員','一樓|Lobby|ロビー','住戶你好，監視器拍到…|Hi, it’s security. I just saw…|警備室です。今、防犯カメラに…','你的車燈沒關。|You left your headlights on.|お車のライト、ついたままですよ。','不要按紅色那顆。|Don’t touch the red button.|赤いボタンを押すな。'],
['爸爸|Dad|お父さん','桃園|Taoyuan|桃園','台北雨很大吧？|Pretty heavy rain in Taipei, huh?|台北、すごい雨なんだって？','騎車小心。|Be careful on your scooter.|バイク、気をつけろよ。','回頭看。回頭看。|Turn around. Turn around.|振り向け。振り向け。'],
['大學同學・阿緯|Wei · College|大学の友人・ウェイ','台北|Taipei|台北','明天一起吃飯？|Want to grab dinner tomorrow?|明日ご飯行く？','明早再回我就好。|You can text me back tomorrow.|返事は明日の朝でいいよ。','我怎麼吃？|How am I going to eat?|どうやって食べるの？'],
['值班護理師|Night nurse|夜勤の看護師','急診室|ER|救急外来','請問是家屬嗎？|Are you related to the patient?|患者さんのご家族の方ですか？','病人已經醒了。|The patient just woke up.|先ほど意識が戻りました。','你剛剛斷氣了。|You stopped breathing a moment ago.|さっき亡くなったの、あなたですよ。'],
['樓下鄰居|Downstairs neighbor|下の階の人','三樓|3F|3階','你有聽見腳步聲嗎？|Do you hear footsteps too?|そっちも足音、聞こえる？','好像是樓上的貓。|It’s probably the upstairs cat.|上の階の猫みたい。','我看得穿你的地板。|I can see through your floor.|そっちの床、下から透けて見えるよ。'],
['外送員・林先生|Lin · Delivery|配達員・林','台北|Taipei|台北','餐點送到囉。|Your order’s here.|配達です。','我在巷口等你。|I’ll wait at the end of the alley.|路地の入口でお待ちしてます。','我就在你床邊。|I’m beside your bed.|ベッドの横にいるよ。'],
['小晴|Ching|チン','新店|Xindian|新店','我剛上計程車。|I just got in a cab.|タクシーに乗ったよ。','到家再打給你。|I’ll call when I’m home.|着いたら電話するね。','駕駛座沒有人。|There’s no one driving.|運転席に誰もいないんだけど。'],
['未知來電|Unknown|非通知','台北|Taipei|台北','聽得到嗎？|Can you hear me?|聞こえる？','抱歉，我打錯了。|Sorry, wrong number.|すみません、間違えました。','換我當你了。|It’s my turn to be you.|今度は僕が君になる番だ。'],
['阿嬤|Grandma|おばあちゃん','台南|Tainan|台南','呷飽未？|Have you eaten yet?|ご飯食べた？','冰箱有留菜喔。|I saved you some dinner.|冷蔵庫におかず、取ってあるよ。','你的照片很好吃。|Your photo tasted good.|写真、おいしかったよ。'],
['計程車司機|Taxi driver|タクシー運転手','北車|Taipei Main|台北駅','你叫的車嗎？|Hi, did you call a taxi?|タクシーをお呼びですか？','我在東三門。|I’m at East Gate 3.|東3番出口にいます。','後座那個也是你嗎？|Is that you in the back too?|後ろにいるのも君？'],
['設計師小珊|Shan · Salon|美容師シャン','西門|Ximen|西門','明天想剪多短？|How short should we go tomorrow?|明日、どれくらい切ろっか？','上次那樣好嗎？|Same as last time?|前と同じでいい？','你的頭先送來了。|Your head got here first.|頭だけ先に届いたよ。'],
['麵店阿豪|Hao · Noodles|麺屋のハオ','板橋|Banqiao|板橋','要留一碗嗎？|Want me to save you a bowl?|一杯取っておく？','還有點湯。|There’s broth left.|スープが残ってるよ。','碗裡那個在叫你。|It’s calling you from the bowl.|丼の中から呼んでるよ。'],
['學妹佳佳|Jia|後輩のジア','台大|NTU|台湾大学','你有看到我的書嗎？|Have you seen my book?|私の本、見かけませんでした？','找到就跟我說。|Let me know if you find it.|見つけたら教えてください。','書裡夾著你的皮。|I found your skin between the pages.|先輩の皮が挟まってましたよ。'],
['車行老闆|Mechanic|整備士','新莊|Xinzhuang|新荘','機車修好了。|Your scooter’s ready.|バイク直ったよ。','明天再來牽。|You can pick it up tomorrow.|明日、取りに来てくださいね。','車底還有一個你。|There’s another you under it.|バイクの下にもう一人、あなたがいる。'],
['二姨|Auntie|叔母さん','三重|Sanchong|三重','要不要來打牌？|Want to play mahjong?|麻雀しない？','我們三缺一。|We need one more.|あと一人なの。','桌下也坐滿了。|There are four more under the table.|卓の下にも4人いるのよ。'],
['阿哲|Zhe|ジェ','夜市|Night market|夜市','要吃什麼？|Want anything?|何食べたい？','我快收攤了。|I’m closing up.|もう店じまいだよ。','我能嚐一口你嗎？|Can I have a bite of you?|ひと口、かじっていい？'],
['同事小芸|Yun · Work|同僚のユン','信義|Xinyi|信義','電梯又卡住了。|The elevator’s stuck again.|またエレベーターが止まった。','我按警鈴了。|I hit the alarm button.|非常ベルを押した。','它停在地下四十四樓。|We’re 44 floors underground.|ここ、地下44階だって。']
,
['麵包店美玲|Mei · Bakery|パン屋のメイ','大安|Da’an|大安','明天一樣兩個嗎？|Two again tomorrow?|明日も二つでいい？','我先幫你留。|I’ll save them for you.|取っとくね。','剛剛你也來買過了。|You were just here, too.|さっきも買いに来たよね。'],
['拖吊車王師傅|Wang · Towing|レッカーの王さん','汐止|Xizhi|汐止','車停哪一邊？|Which side are you parked on?|車、どっち側ですか？','我開雙黃燈。|My hazards are on.|ハザードつけてます。','車裡那個是你嗎？|Is that you in the car?|車に乗ってるの、あなたですか？'],
['跑友小安|An · Running club|ラン仲間のアン','河濱|Riverside|河川敷','你還在跑嗎？|Still out running?|まだ走ってる？','我在橋下等你。|I’m under the bridge.|橋の下で待ってるね。','你怎麼一直跟在我後面？|Why are you following me?|なんでずっとついてくるの？'],
['錄音師阿南|Nan · Studio|録音のナン','中山|Zhongshan|中山','再聽一次好嗎？|Can you listen again?|もう一回聴いてくれる？','我傳給你了。|I just sent it.|今送ったよ。','有一軌是你的呼吸聲。|One track is just you breathing.|一つ、君の息だけのトラックがある。'],
['隔壁許阿姨|Mrs. Hsu · Next door|お隣の許さん','隔壁|Next door|隣の部屋','你有帶鑰匙嗎？|Got your keys?|鍵、持ってる？','門口有個袋子。|There’s a bag by the door.|玄関に袋があるよ。','你家門怎麼自己開了？|Your door just opened by itself.|そっちのドア、勝手に開いたよ。'],
['阿廷|Ting|ティン','自助洗衣店|Laundromat|コインランドリー','衣服烘好了嗎？|Is the laundry dry yet?|乾燥、もう終わった？','我再等一下。|I’ll wait a bit.|もうちょっと待つよ。','裡面有人在敲。|Someone’s knocking from inside.|中から誰かが叩いてる。']
];
const clues = ['眼窩變黑、流出黑淚|Black tears from hollow eyes|目が真っ黒になり、黒い涙が流れた','額頭長出第三隻眼|A third eye opened on the forehead|額にもう一つ目が開いた','嘴角裂到耳邊|A grin that split both cheeks|口が耳まで裂けた','雙眼翻白、嘴巴消失|Eyes went white. Mouth vanished.|白目をむいて口が消えた','身後冒出鬼臉|A face appeared behind them|背後に不気味な顔が現れた','掌心長出眼睛|An eye opened in their palm|手のひらに目が開いた'];
// Indexed by contact. The light source belongs to the location, not the role.
const lightSources = [
  'kitchen','traffic','monitor','hall','lamp','shadow','monitor','traffic',
  'tv','traffic','hall','hall','traffic','tunnel','lamp','tv',
  'tunnel','shadow','kitchen','monitor','traffic','lamp','traffic','hall',
  'kitchen','traffic','shadow','monitor','hall','lamp'
];
clues.push(
  '瞳孔縮成兩道豎縫|Their pupils narrowed to vertical slits|瞳孔が猫のように縦に細くなった',
  '五官像泥一樣往下滑|Their face melted like wet clay|顔が泥のように溶け落ちた',
  '臉頰開始潰爛|Their cheek started to rot|頬がただれ始めた'
);

clues.push('臉頰多了一雙眼睛|A second pair of eyes opened on their cheeks|頬にもう一組の目が開いた',
  '下巴長出第二張嘴|A second mouth opened on their chin|あごに二つ目の口が開いた');

clues.push('身後站著另一個自己|Their double was right behind them|背後にもう一人、同じ人がいた',
  '一雙手從背後伸來，摀住了嘴|Hands reached from behind and covered their mouth|背後から伸びた手が口をふさいだ');

function buildNightDeck(practice, seed) {
  // Same seed, same order, timing and effects across devices.
  let state = Number(seed) >>> 0;
  const random = seed == null ? Math.random : () => {
    state = (Math.imul(state,1664525)+1013904223) >>> 0;
    return state/4294967296;
  };
  const shuffle = list => {
    const a = list.slice();
    for (let i=a.length-1;i>0;i--) {
      const j=Math.floor(random()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  };
  const ids = contacts.map((_,i)=>i);
  const order = shuffle(ids).slice(0,16);
  const roles = [0,1,...shuffle([0,0,1,1]),...shuffle([0,0,0,1,1,1,1]),...shuffle([0,0,1,1,1,1,1])];
  const middle=shuffle(roles.map((_,i)=>i).filter(i=>i>=5 && i<16 && roles[i]));
  const mutations=new Map();
  // Reserve two distinct matches before assigning repeat callers.
  if(!practice) {
    const slots=shuffle(roles.map((_,i)=>i).filter(i=>i>1 && i<16 && roles[i] && !middle.slice(0,4).includes(i)));
    const groups=[[0,1,5],[3,4,9],[2,7,10]];
    const cast=groups.map((group,i)=>{
      mutations.set(slots[i],6+i);
      return [slots[i],group];
    });
    mutations.set(middle[2],11);
    mutations.set(middle[3],12);
    cast.push([middle[2],[11,14,15]],[middle[3],[16,17,21]]);
    const chosen=new Set();
    for(const [slot,group] of [...cast,[middle[0],ids.slice(0,16)],[middle[1],ids.slice(16,24)]]) {
      const id=shuffle(group.filter(id=>!chosen.has(id)))[0], previous=order.indexOf(id);
      chosen.add(id);
      if(previous>=0) order[previous]=order[slot];
      order[slot]=id;
    }
  }
  if (practice) {
    order.splice(1,15,order[0]);
  } else {
    // Four callbacks. Some callers change sides, but a repeat alone proves nothing.
    const flips = shuffle([true,false,random()<.5,random()<.5]);
    for (const flip of flips) {
      const candidates = ids.filter(i=>i<15 && !order.slice(16).includes(order[i])
        && (roles[i]!==roles[order.length])===flip);
      order.push(order[shuffle(candidates)[0]]);
    }
  }
  const late = new Set();
  for (const [from,to,count] of [[6,13,2],[13,20,random()<.5?2:3]]) {
    const positions=roles.map((_,i)=>i).slice(from,to);
    for (const role of [0,1]) {
      const pool=shuffle(positions.filter(i=>roles[i]===role));
      pool.slice(0,role?count:1).forEach(i=>late.add(i));
    }
  }
  // Five calls per stage. Late calls use the faster end of each range.
  const stages=[[2,1,1,1.3],[1.9,.85,1,1.2],[1.8,.75,.87,1],[1.7,.65,.78,.9]];
  const deck=order.map((id,i)=>{
    const [duration,min,split,max]=practice?[3.4,1.7,1.7,1.7]:stages[Math.floor(i/5)];
    const fast=min+random()*(split-min);
    const windowSec=late.has(i)?fast:split+random()*(max-split);
    const reveal=duration-Math.max(mutations.get(i)>=11 ? .87 : 0,windowSec);
    let variant=roles[i]?'x':'';
    if (!practice && i>=5 && roles[i] && id<24) {
      if (middle.slice(0,2).includes(i)||random()<.46) variant=id<16?'bg':'hand';
    }
    const faceKind=(id>=16?0:Math.floor(id/4))+id;
    return {
      id, fake:!!roles[i], kind:id>=24 ? 9+id%2 : variant==='bg'?4:variant==='hand'?5:faceKind%4,
      variant, wide:!practice && i>=5, reconnect:false,
      interference:!practice && i>=5 && random()<.36,
      cue:Math.floor(random()*4), duration, reveal,
      late:late.has(i), callback:i>=16,
      effect: practice ? 'cut' : shuffle(['cut','creep','echo'])[0]
    };
  });
  // Draw extras after the deck so existing challenge seeds keep their answers.
  if (practice) return deck;
  const uninterrupted = new Set([2,7,12,17]);
  for (const [first,last] of [[2,6],[8,12],[14,17]]) {
    deck[first+Math.floor(random()*(last-first+1))].quiet=true;
  }
  deck[19].quiet=true;
  // Only schedule interludes where the player can still get another call.
  const free=deck.filter((c,i)=>i>=4 && i<17 && !uninterrupted.has(i));
  const possible=shuffle(free.filter(c=>c.fake));
  if(random()<.80) possible.pop().reconnect=true;
  possible.pop().delay=true;
  if(random()<.65) {
    const eligible=free.filter(c=>!c.delay && !c.reconnect && deck.indexOf(c)>=10);
    shuffle(eligible)[0].falseEnd=true;
  }
  // Pick distinct locations first. Do this last to preserve existing challenge seeds.
  const candidates=shuffle(deck.slice(2));
  const used=new Set();
  const quota=[3,5];
  for(const distinct of [true,false]) {
    for(const call of candidates) {
      const type=lightSources[call.id], role=Number(call.fake);
      if(call.light || !quota[role] || (distinct && used.has(type))) continue;
      used.add(type);
      quota[role]--;
      const duration=Math.min(1.04+random()*.37,call.duration-.78);
      const start=Math.max(.18,Math.min(call.duration-duration-.58,call.reveal-duration*(.32+random()*.45)));
      call.light={type,start,duration,reverse:random()<.5,sourceX:call.id===0 ? .13 : .5};
    }
  }
  // Keep the short reveal separate from last-second calls. Its disappearance
  // changes the image only, never the caller's identity or the scoring window.
  const fleeting=shuffle(deck.filter((c,i)=>i>=3 && c.fake && !c.late && !c.delay));
  for(const c of fleeting.slice(0,random()<.5?2:3)){
    // Leave a quarter second to hang up even after the face returns to normal.
    const maxWindow=stages[Math.floor(deck.indexOf(c)/5)][3];
    c.brief=Math.min(.62+random()*.12,maxWindow-.26);
    c.reveal=Math.min(c.reveal,c.duration-c.brief-.26);
  }

  // Only successful blocks play a lunge. Never stack with a second ending.
  let remaining=3;
  for(const [i,c] of deck.entries()) {
    if(i<2 || !c.fake || c.reconnect || c.falseEnd || c.delay || deck[i-1].shock) continue;
    if(remaining && random()<.32) {
      c.shock=true;
      remaining--;
    }
  }
  for(const [slot,kind] of mutations){
    deck[slot].variant=({6:'slit',7:'melt',8:'decay',11:'double',12:'cover'})[kind];
    deck[slot].kind=kind;
  }
  return deck;
}
