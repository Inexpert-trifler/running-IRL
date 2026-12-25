const runners = {
  mara: {name:'Mara', price:0, shirt:'#087679', scarf:'#e03917', hair:'#241613', skin:'#b86439', pants:'#584337'},
  orion: {name:'Orion', price:45, shirt:'#d78722', scarf:'#193a60', hair:'#45271c', skin:'#804728', pants:'#263546'},
  lyra: {name:'Lyra', price:90, shirt:'#6835bf', scarf:'#58ffdb', hair:'#efdfbc', skin:'#dc976b', pants:'#271c43'}
};
const upgradePrices=[20,40,75];
const increments={magnet:2,shield:3,boost:1};

const shop=document.querySelector('#shop');
const openShop=document.querySelector('#openShop');
const notice=document.querySelector('#saveNotice');
const shopStatus=document.querySelector('#shopStatus');
const account=document.querySelector('#account');
const validNumber=value=>Number.isSafeInteger(value) && value>=0 ? value : 0;
function loadProgress(){
  let data;
  try {
    data=JSON.parse(localStorage.getItem(saveKey)) || {};
  } catch {
    data={};
    notice.hidden=false;
  }
  const owned=Object.keys(runners).filter(id=>id==='mara' || (Array.isArray(data.owned) && data.owned.includes(id)));
  const levels={};
  for(const key of powerNames) levels[key]=Math.min(upgradePrices.length,validNumber(data.levels?.[key]));
  return {goals:readGoals(data.goals,localDay()),wallet:validNumber(data.wallet),best:validNumber(data.best),owned,
    selected:owned.includes(data.selected)?data.selected:'mara',levels};
}
let progress=loadProgress();
function durationFor(name){
  return powers[name].duration+progress.levels[name]*increments[name];
}
function refreshAccount(){
  account.textContent=progress.wallet+' coins   ·   Best '+progress.best.toLocaleString()+' pts';
  document.querySelector('#shopBalance').textContent=progress.wallet+' coins';
}
function saveProgress(){
  try {
    localStorage.setItem(saveKey,JSON.stringify(progress));
    notice.hidden=true;
  } catch {
    notice.hidden=false;
  }
  refreshAccount();
}
function bankRun(changes){
  if(notice.hidden) progress=loadProgress();
  else rollDay();
  for(const [key,value] of Object.entries(changes)){
    progress.goals.total[key]+=value;
    progress.goals.daily[key]+=value;
  }
  progress.wallet+=changes.coins;
  progress.best=Math.max(progress.best,scoreRun());
  awardGoals();
  saveProgress();
}
const portraits={};
function renderShop(){
  refreshAccount();
  for(const [id,character] of Object.entries(runners)){
    const button=document.querySelector('#runner-'+id);
    const selected=progress.selected===id;
    const owned=progress.owned.includes(id);
    button.disabled=selected || (!owned && character.price>progress.wallet);
    button.closest('.runnerCard').classList.toggle('selected',selected);
    button.textContent=selected?'Equipped':owned?'Equip':character.price+' coins';
  }
  for(const name of powerNames){
    const level=progress.levels[name];
    const price=upgradePrices[level];
    const duration=durationFor(name);
    document.querySelector('#duration-'+name).textContent='Lv '+(level+1)+' · '+duration+'s'+(price?' → '+(duration+increments[name])+'s':'');
    const button=document.querySelector('#upgrade-'+name);
    button.textContent=price?price+' coins':'Max level';
    button.disabled=!price || progress.wallet<price;
  }
}
function buy(id){
  if(!shop.open) return;
  if(notice.hidden) progress=loadProgress();
  const character=runners[id];
  const price=character?(progress.owned.includes(id)?0:character.price):upgradePrices[progress.levels[id]];
  if(price===undefined || price>progress.wallet) return renderShop();
  progress.wallet-=price;
  if(character){
    if(!progress.owned.includes(id)) progress.owned.push(id);
    progress.selected=id;
    shopStatus.textContent=character.name+' equipped';
  }else{
    progress.levels[id]++;
    shopStatus.textContent=powers[id].label+' upgraded to '+durationFor(id)+' seconds';
  }
  saveProgress();
  renderShop();
}
for(const [id,character] of Object.entries(runners)){
  const card=document.createElement('div');
  card.className='runnerCard';
  card.style.setProperty('--shirt',character.shirt);
  card.innerHTML='<img alt="" hidden><b>'+character.name+'</b><button id="runner-'+id+'"></button>';
  const button=card.querySelector('button');
  button.onclick=()=>buy(id);
  button.setAttribute('aria-description',character.name);
  document.querySelector('#characters').append(card);
}
for(const name of powerNames){
  const row=document.createElement('div');
  row.className='upgradeRow';
  row.style.setProperty('--accent',powers[name].color);
  row.innerHTML='<b>'+powers[name].label+'</b><span id="duration-'+name+'"></span><button id="upgrade-'+name+'"></button>';
  const button=row.querySelector('button');
  button.onclick=()=>buy(name);
  button.setAttribute('aria-description','Upgrade '+powers[name].label);
  document.querySelector('#upgrades').append(row);
}
openShop.onclick=()=>{
  shopStatus.textContent='';
  if(view.portraits && !portraits.mara){
    Object.assign(portraits,view.portraits());
    for(const [id,url] of Object.entries(portraits)){
      const img=document.querySelector('#runner-'+id).parentElement.querySelector('img');
      img.src=url;
      img.hidden=false;
    }
  }
  renderShop();
  shop.showModal();
};
document.querySelector('#closeShop').onclick=()=>shop.close();
window.addEventListener('storage',event=>{
  if(event.key!==saveKey) return;
  progress=loadProgress();
  renderShop();
  if(goalsDialog.open) renderGoals();
});
if(awardGoals()) saveProgress();
refreshAccount();
