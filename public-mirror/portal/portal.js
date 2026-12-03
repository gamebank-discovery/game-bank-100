'use strict';
const element = (tag, className, value) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = value;
  return node;
};
const byId = id => document.getElementById(id);
const genres = [
  ['スポーツ・野球', /スポーツ|野球|競馬|フライト/],
  ['経営・シミュレーション', /経営|商売|商店|シミュレーション|街づくり|生産|クラフト/],
  ['カード・クイズ', /カード|ポーカー|クイズ|デッキ/],
  ['ダンジョン・ハクスラ', /ハクスラ|ダンジョン|ローグ/],
  ['放置・育成', /放置|育成|モンスター|クリッカー|コレクション|どうぶつ/],
  ['対戦・協力', /対戦|協力|PvP|レイド|バトル|ギルド/i],
  ['RPG・冒険', /RPG|冒険|探索|ファンタジー|FFA/i],
  ['パズル・脳トレ', /パズル|脳トレ|物理/],
  ['アクション・レース', /アクション|レース|弾幕/],
  ['音楽・リズム', /音楽|リズム|ダンス/],
  ['暮らし・おでかけ', /暮らし|コーデ|旅行|おでかけ/],
  ['バカゲー', /バカゲー/],
  ['物語・ノベル', /ノベル|インタラクティブフィクション/],
  ['シューティング', /シューティング/],
  ['戦略・ストラテジー', /ストラテジー|タワーディフェンス/],
  ['ホラー', /ホラー/], ['サバイバル', /サバイバル/], ['学習', /学習/]
];
const storageKey = 'gamebank.portal.saved.v1';
let saved = new Set();
try {
  const entries = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (Array.isArray(entries)) saved = new Set(entries.filter(id => typeof id === 'string'));
} catch { /* Favorites remain usable for this visit. */ }

const colors = [
  ['#c5e5ce','#9ac4a9','⚾'], ['#f4dbc1','#d9b589','🏠'], ['#e0d9ed','#bcb1d1','🃏'],
  ['#d8d6ed','#b5b1d1','💎'], ['#dfe9b9','#bbc892','🌱'], ['#fac7b6','#dfa795','🛡️'],
  ['#c4e3d9','#97c3b6','🧭'], ['#e9d7e6','#d2b5cc','🧩'], ['#ffe2ac','#dfc58f','🕹️'],
  ['#c8dfef','#a8bfd1','🎵'], ['#efdfbf','#d1bf9d','🗺️'], ['#f4d2c3','#ddb7a4','🎪'],
  ['#e3d8e9','#bfb0c8','📖'], ['#cfdfed','#a9c3db','🚀'], ['#eddfc4','#cfbd95','♟️'],
  ['#ddd5e7','#b1a5c6','👻'], ['#e9dfbd','#c6b981','⛺'], ['#daead2','#b2cba3','📚'], ['#d5e1d2','#afc4ad','🎮']
];
const suggested = [
  'c:alchemist','b:146','c:pennant-race-online','c:gilded-hand','b:166','c:megufort','c:nostalgia-shotengai','b:151',
  'c:petapeta','c:reutopia','b:145','c:arkhomu','c:orb-cascade','b:167','c:megudan','b:168',
  'c:daikaisen','b:111','c:hero60rpg','c:spacejk','b:165','c:akindo','b:141','c:resuba'
];
const editorial = {
  alchemist:'ペットを育てるか、商人になるか。冒険の合間に仲間とのおしゃべりも楽しめる。',
  'pennant-race-online':'選手を育ててペナントレースへ。野球チームを率いる楽しさをブラウザで。',
  'gilded-hand':'手札とレリックを見比べて、次の一手でどこまで得点を伸ばせるか。',
  megufort:'拾った武器が要塞の火力に。敵の群れに合わせて装備を組み替えよう。',
  'nostalgia-shotengai':'ものづくりと放置プレイで、レトロな商店街の経営に挑む。',
  petapeta:'クレーンで集めたシールを交換。コレクションに次の一枚を加えよう。',
  reutopia:'戦いも、生産も、取引も。自分のペースで役割を見つけるシミュレーションRPG。',
  arkhomu:'お気に入りのホムンクルスを育て、合成を重ねてダンジョンに挑もう。',
  'orb-cascade':'物理の動きとビルドの組み合わせを考えるローグライト。',
  megudan:'ダンジョンから持ち帰った装備で、次の出撃に備えるソロ向けRPG。',
  daikaisen:'海の上に自分の箱庭を築き、海戦に挑むシミュレーション。',
  hero60rpg:'次の戦闘までの一分で育成方針を練ろう。短い間隔で遊べるテキストRPG。',
  spacejk:'ドット絵とシール帳が好きな人へ。少しずつ集める放置コレクション。',
  akindo:'旅先での生産と商売を楽しむ、商人が主役の冒険。',
  resuba:'懐かしのネットミームが手札になる、対戦カードゲーム。'
};
const sourceStates = Object.freeze({all:'すべて', latest:'今回の追加', world:'世界のゲーム', creators:'ポチゲー掲載作', bank:'GAME BANK作品', saved:'お気に入り'});
const query = byId('query'), genre = byId('genre'), shelf = byId('shelf');
const place = byId('place'), language = byId('lang');
let games = [], scope = 'all', limit = 24, filterWarning = '';
let collection = null, remainingParts = [], unreadCount = 0, reading = false;
const unavailableParts = [];
const normalized = value => String(value || '').normalize('NFKC').toLocaleLowerCase('ja').trim();
function destination(raw, internal = false) {
  try {
    const u = new URL(raw, location.origin);
    if (u.protocol === 'https:' || (internal && u.origin === location.origin && u.protocol === 'http:')) return u.href;
  } catch { /* Invalid catalog entry. */ }
  return '';
}
function prepare(item, origin, event = null, isNew = false) {
  const isBank = origin === 'bank';
  const tags = isBank ? [item.category, item.genre].filter(Boolean) : item.tags;
  const facets = genres.filter(([, regex]) => regex.test(tags.join(' '))).map(([label]) => label);
  if (!facets.length) facets.push('その他');
  const author = isBank ? (item.author || 'GAME BANK') : item.author;
  const blurb = isBank ? item.description : (item.note || editorial[item.id] || '');
  const languages = item.languages || [];
  const url = destination(item.url, isBank);
  if (!url) return null;
  return {
    id:({bank:'b:',creators:'c:',world:'w:'})[origin] + item.id, title:item.title, url, author, tags, facets, origin, blurb,
    event, languages, isNew,
    thumb:event && item.cover?.startsWith('https://img.itch.zone/') ? item.cover : isBank && item.thumbnail?.startsWith('/') ? destination(item.thumbnail, true) : '',
    emoji:isBank ? item.emoji : '', info:item.infoOnly ? 'https://pochi-games.com/pochi-game/portal/games/' + encodeURIComponent(item.id) : '',
    keywords:normalized([item.title, author, ...tags, ...facets, blurb, event?.country, event?.region, event?.name, ...languages].join(' '))
  };
}
function setFavorite(button, game) {
  const on = saved.has(game.id);
  button.textContent = on ? '♥' : '♡';
  button.setAttribute('aria-pressed', String(on));
  button.setAttribute('aria-label',game.title + (on ? 'をお気に入りから外す' : 'をお気に入りに保存'));
}
function link(text, href, className) {
  const a = element('a', className, text);
  a.href = href;
  if (new URL(href, location.origin).origin !== location.origin) {
    a.target = '_blank'; a.rel = 'noopener noreferrer';
  }
  return a;
}
function card(game) {
  const article = element('article','card');
  const fallback = colors[colors.length - 1];
  const [sky,speck,icon] = colors[genres.findIndex(([name]) => name === game.facets[0])] || fallback;
  const art = element('div','art');
  art.style.setProperty('--sky',sky); art.style.setProperty('--speck',speck);
  art.setAttribute('aria-hidden','true');
  art.append(element('span','illustration',game.emoji || icon));
  if (game.thumb) {
    const img = element('img','shot');
    img.alt = ''; img.referrerPolicy = 'no-referrer'; img.loading = 'lazy'; img.src = game.thumb;
    img.addEventListener('error',() => img.remove(),{once:true}); art.append(img);
  }
  const favorite = element('button','fav'); favorite.type='button';
  setFavorite(favorite,game);
  favorite.addEventListener('click',() => {
    if (saved.has(game.id)) saved.delete(game.id); else saved.add(game.id);
    try { localStorage.setItem(storageKey,JSON.stringify([...saved])); } catch { /* Session-only mode. */ }
    if (scope === 'saved') { paint(); (shelf.querySelector('.fav') || byId('sources').querySelector('[aria-pressed=true]')).focus(); }
    else setFavorite(favorite,game);
  });
  const inner = element('div','card-inner');
  const heading = element('h3');
  heading.dir = 'auto';
  heading.append(link(game.title, game.info || game.url,'title'));
  inner.append(element('span','kind',game.event ? game.event.country + 'のゲームジャム' : (game.origin==='bank'?'GAME BANK作品':'クリエイター作品')),heading,element('p','author',game.author));
  const detail = game.blurb || game.tags.slice(0,3).map(tag => '#' + tag).join('　');
  if (detail) inner.append(element('p','blurb',detail));
  if (game.event) {
    const source = link(game.event.name, game.event.url, 'jam-link');
    source.setAttribute('aria-label','出展イベント ' + game.event.name);
    inner.append(source);
    if (game.languages.length) inner.append(element('span','game-lang',game.languages.join('・')));
  }
  const foot=element('div','card-foot');
  foot.append(element('span','genre-tag', game.info ? '接続状況を確認中' : game.facets[0]),link(game.info ? '作品情報を見る' : (game.event ? '作者のページで遊ぶ' : game.origin==='creators' ? '公式で遊ぶ' : '作品を開く'),game.info || game.url,'play'));
  inner.append(foot);article.append(art, favorite, inner);return article;
}
function currentMatches() {
  const words = normalized(query.value).split(/\s+/).filter(Boolean);
  return games.filter(game => {
    const inScope = scope === 'all' || scope === game.origin || (scope === 'latest' && game.isNew) || (scope === 'saved' && saved.has(game.id));
    const inPlace = !place.value || game.event?.country === place.value || game.event?.region === place.value;
    return inScope && inPlace && (!genre.value || game.facets.includes(genre.value)) &&
      (!language.value || game.languages.includes(language.value)) && words.every(w => game.keywords.includes(w));
  });
}
function paint() {
  const matches = currentMatches();
  const notice = byId('notice');
  const view = collectionView();
  const total = matches.length + (view.all ? unreadCount : 0);
  const scanning = view.search && unreadCount > 0;
  byId('amount').value = (scanning ? '検索中…' : total + ' 作品');
  notice.textContent = filterWarning || (scanning ? '公開カタログを検索しています…' : matches.length || total ? '' : scope==='saved' && !saved.size ? 'カードのハートを押すと、ここにお気に入りが並びます。' : '条件に合う作品がありません。検索語やジャンルを変えてみてください。');
  notice.hidden = !notice.textContent;
  shelf.replaceChildren(...matches.slice(0,limit).map(card));
  byId('clear').hidden = !query.value && !genre.value && !place.value && !language.value && scope==='all';
  byId('world-note').hidden = !(scope==='world' || scope==='latest' || place.value || language.value);
  const more=byId('more');more.hidden = total <= limit || (matches.length < limit && unreadCount > 0);
  more.textContent = 'もっと見る（残り' + Math.max(0,total-limit) + '作品）';
  document.querySelectorAll('[data-scope]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.scope === scope)));
  if (view.search || (view.all && matches.length < limit)) loadParts();
}
function collectionView() {
  if (!collection || scope==='bank' || scope==='creators' || (place.value && place.value!=='国際オンライン') || language.value) {
    return {all:false, search:false};
  }
  if (scope==='saved') {
    const known = new Set(games.filter(g=>saved.has(g.id)).map(g=>g.id));
    return {all:false, search:[...saved].some(id=>id.startsWith('w:') && !known.has(id))};
  }
  const search = Boolean(query.value.trim() || genre.value);
  return {all:!search, search};
}
async function readPart(part) {
  const entries = await rows('/portal/collections/'+part.file);
  if (entries.length!==part.count) throw new Error('カタログ件数エラー');
  return entries.map(([id,title,author,address,eventIndex,tagIds,cover])=>{
    const tags = tagIds.map(index=>collection.tags[index]);
    return prepare({id, title, author, url:'https://'+address, tags:tags.length ? tags : ['ブラウザゲーム'],
      cover:cover ? 'https://img.itch.zone/'+cover : ''}, 'world', collection.events[eventIndex], true);
  }).filter(Boolean);
}
async function loadParts() {
  if (reading || !remainingParts.length) return;
  reading=true;
  const batch=remainingParts.splice(0,collectionView().search ? 4 : 1);
  const results=await Promise.allSettled(batch.map(readPart));
  results.forEach((result,index)=>{
    unreadCount-=batch[index].count;
    if (result.status==='fulfilled') games.push(...result.value);
    else unavailableParts.push(batch[index]);
  });
  if (unavailableParts.length) filterWarning='一部の作品を取得できませんでした。ページを再読み込みしてください。';
  reading=false;
  paint();
}
function readFilters() {
  const p = new URLSearchParams(location.search);
  query.value = p.get('q') || '';
  genre.value = p.get('genre') || '';
  if (!genre.value) genre.value = '';
  place.value = p.get('place') || '';
  language.value = p.get('lang') || '';
  const value=p.get('scope');
  scope=Object.hasOwn(sourceStates,value) ? value : 'all';
  limit=24;
}
function change() {
  limit=24;
  const url=new URL(location.href);
  for (const [k,v] of [['q',query.value.trim()],['genre',genre.value],['place',place.value],['lang',language.value],['scope',scope==='all' ? '' : scope]]) {
    if (v) url.searchParams.set(k,v); else url.searchParams.delete(k);
  }
  history.replaceState(null,'',url);
  paint();
}
async function readJson(path) {
  const response=await fetch(path);
  if (!response.ok) throw new Error('カタログ取得失敗');
  return response.json();
}
async function rows(path) {
  const data = await readJson(path);
  if (!Array.isArray(data)) throw new Error('カタログ形式エラー');
  return data;
}
async function worldCatalog() {
  const data = await readJson('/portal/world.json');
  return data.games.map(item => prepare(item, 'world', data.events[item.event])).filter(Boolean);
}
function addWorldFilters(world) {
  const regions = new Map();
  const languages = new Set();
  for (const game of world) {
    const {region, country} = game.event;
    if (!regions.has(region)) regions.set(region,new Set());
    regions.get(region).add(country);
    game.languages.forEach(value => languages.add(value));
  }
  for (const [region,countries] of [...regions].sort(([a],[b]) => a.localeCompare(b,'ja'))) {
    const group = document.createElement('optgroup');
    group.label = region;
    if (!countries.has(region)) group.append(new Option(region+'全体',region));
    for (const country of [...countries].sort((a,b)=>a.localeCompare(b,'ja'))) group.append(new Option(country,country));
    place.append(group);
  }
  for (const value of [...languages].sort((a,b)=>a.localeCompare(b,'ja'))) language.add(new Option(value,value));
}
async function start() {
  const [bank,creators,international,more] = await Promise.allSettled([rows('/data/games.json'),rows('/portal/creators.json'),worldCatalog(),readJson('/portal/collections/index.json')]);
  if (more.status==='fulfilled') {
    collection=more.value;
    remainingParts=[...collection.parts];
    unreadCount=collection.total;
  }
  const own=bank.status==='fulfilled' ? bank.value.filter(g => g.listed && g.playable && !g.hidden && g.url).map(g=>prepare(g,'bank')) : [];
  const other=creators.status==='fulfilled' ? creators.value.map(g=>prepare(g,'creators')) : [];
  const world = international.status==='fulfilled' ? international.value : [];
  const firstPicks = suggested.flatMap((id,i) => world[i] ? [world[i].id,id] : [id]);
  const order = new Map(firstPicks.map((id,i)=>[id,i]));
  games=[...own,...other,...world].filter(Boolean).sort((a,b)=>(order.get(a.id)??order.size)-(order.get(b.id)??order.size) || a.title.localeCompare(b.title,'ja'));
  addWorldFilters(collection ? [...world, {event:collection.events[0], languages:[]}] : world);
  if ([bank,creators,international,more].some(result => result.status==='rejected')) filterWarning = '一部の作品を読み込めませんでした。ページを再読み込みしてください。';
  for (const name of [...genres.map(([name])=>name),'その他']) if (collection || games.some(g=>g.facets.includes(name))) genre.add(new Option(name,name));
  readFilters(); paint();
}
byId('filters').addEventListener('submit',e=>{ e.preventDefault();change(); });
query.addEventListener('input',change);genre.addEventListener('change',change);
for (const control of [place,language]) control.addEventListener('change',()=>{
  if (control.value && !['world','all','latest','saved'].includes(scope)) scope='world';
  change();
});
byId('sources').addEventListener('click',e=>{const b=e.target.closest('[data-scope]');if (b) {scope=b.dataset.scope;if (scope==='creators' || scope==='bank') {place.value='';language.value='';}change();}});
byId('clear').addEventListener('click',()=>{query.value='';genre.value='';place.value='';language.value='';scope='all';change();query.focus();});
byId('saved-link').addEventListener('click',e=>{e.preventDefault();scope='saved';query.value='';genre.value='';place.value='';language.value='';change();byId('discover').scrollIntoView();});
byId('more').addEventListener('click',()=>{const previous=limit;limit +=24;paint();shelf.children[previous]?.querySelector('a')?.focus({preventScroll:true});});
window.addEventListener('popstate',()=>{readFilters();paint();});
start().catch(()=>{byId('notice').hidden=false;byId('notice').textContent='作品を読み込めませんでした。再読み込みしてください。';});
