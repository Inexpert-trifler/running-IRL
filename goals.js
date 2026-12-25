const goalsDialog=document.querySelector('#goals');
const openGoals=document.querySelector('#openGoals');
const rewardToast=document.querySelector('#rewardToast');
const achievements=[
  {id:'switchback',title:'Switchback',metric:'turns',target:1,unit:'turn',reward:10},
  {id:'collector',title:'Treasure hunter',metric:'coins',target:100,unit:'coins collected',reward:25},
  {id:'charged',title:'Fully charged',metric:'pickups',target:12,unit:'power-ups',reward:25},
  {id:'record',title:'High flyer',metric:'best',target:2000,unit:'points in one run',reward:35},
  {id:'circuit',title:'Full circle',metric:'laps',target:1,unit:'complete lap',reward:50},
  {id:'distance',title:'Trail legend',metric:'meters',target:5000,unit:'meters',reward:80}
];
const dailyPool=[
  {id:'sprint',title:'Run 100 meters',metric:'meters',target:100,reward:15},
  {id:'gold',title:'Collect 20 coins',metric:'coins',target:20,reward:10},
  {id:'bend',title:'Make 5 turns',metric:'turns',target:5,reward:15},
  {id:'trek',title:'Run 250 meters',metric:'meters',target:250,reward:20},
  {id:'stash',title:'Collect 45 coins',metric:'coins',target:45,reward:20},
  {id:'power',title:'Grab 3 power-ups',metric:'pickups',target:3,reward:10}
];
function localDay(now=new Date()){
  return Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000;
}
function dailyGoals(day){
  return [0,1,2].map(i=>dailyPool[(day+i)%dailyPool.length]);
}
function readGoals(data,day){
  function counters(source){
    const counts={};
    for(const metric of ['meters','turns','coins','pickups','laps']) counts[metric]=validNumber(source?.[metric]);
    return counts;
  }
  const sameDay=data?.day===day;
  return {day,total:counters(data?.total),daily:counters(sameDay?data.daily:null),
    paid:achievements.filter(g=>Array.isArray(data?.paid)&&data.paid.includes(g.id)).map(g=>g.id),
    dailyPaid:dailyGoals(day).filter(g=>sameDay&&Array.isArray(data.dailyPaid)&&data.dailyPaid.includes(g.id)).map(g=>g.id)};
}
let toastTimer;
function awardGoals(){
  const state=progress.goals;
  let bonus=0;
  function pay(list,counts,paid){
    for(const goal of list){
      if(counts[goal.metric]>=goal.target && !paid.includes(goal.id)){
        bonus+=goal.reward;
        paid.push(goal.id);
      }
    }
  }
  pay(dailyGoals(state.day),state.daily,state.dailyPaid);
  pay(achievements,{...state.total,best:progress.best},state.paid);
  if(bonus){
    progress.wallet+=bonus;
    rewardToast.textContent='Goal complete  ·  +'+bonus+' coins';
    rewardToast.hidden=false;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>rewardToast.hidden=true,2400);
  }
  return bonus;
}
function rollDay(){
  const day=localDay();
  if(day===progress.goals.day) return;
  progress.goals=readGoals(progress.goals,day);
  saveProgress();
  if(goalsDialog.open) renderGoals();
}
function renderGoals(){
  const state=progress.goals;
  document.querySelector('#goalBalance').textContent=progress.wallet+' coins';
  function list(selector,items,counts,paid){
    const container=document.querySelector(selector);
    container.replaceChildren();
    for(const g of items){
      const amount=Math.min(g.target,counts[g.metric]);
      const complete=paid.includes(g.id);
      const row=document.createElement('div');
      row.className='goalRow'+(complete?' paid':'');
      const subtitle=g.unit?' '+g.unit:'';
      row.innerHTML='<div><b>'+g.title+'</b><small>'+amount+' / '+g.target+subtitle+'</small>'+
        '<progress value="'+amount+'" max="'+g.target+'"></progress></div><strong>'+
        (complete?'✓ ':'+')+g.reward+' coins</strong>';
      container.append(row);
    }
  }
  list('#today',dailyGoals(state.day),state.daily,state.dailyPaid);
  list('#milestones',achievements,{...state.total,best:progress.best},state.paid);
}
openGoals.onclick=()=>{
  rollDay();
  renderGoals();
  goalsDialog.showModal();
  goalsDialog.scrollTop=0;
};
document.querySelector('#closeGoals').onclick=()=>goalsDialog.close();
document.querySelector('#spend').onclick=()=>{
  goalsDialog.close();
  openShop.click();
};
setInterval(rollDay,1000);
