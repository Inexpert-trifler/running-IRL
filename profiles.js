const playerName = document.querySelector('#playerName');
const boardKey = 'ridge-relay.leaderboard.v1';
const nameLabel = document.querySelector('#nameLabel');

function cleanName(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g,' ').slice(0,20) : '';
}
const profilesDialog=document.querySelector('#profiles');
const profileForm=document.querySelector('#profileForm');
const profileError=document.querySelector('#profileError');
const profileKey='ridge-relay.players.v1';
const originalKey='ridge-relay.progress.v1';
const welcome=message.cloneNode(true);
function readRoster(){
  const roster=JSON.parse(localStorage.getItem(profileKey));
  if(!roster) return null;
  if(!Array.isArray(roster.players) || !roster.players.some(p=>p.id===roster.active) ||
    !roster.players.every(p=>typeof p.id==='string' && /^[a-z0-9-]+$/.test(p.id) && cleanName(p.name))){
    throw Error('Invalid player list');
  }
  return roster;
}
// Keep the original save in place, including rewards and purchases.
function initialPlayer(){
  let name='Runner';
  try{
    const roster=readRoster();
    if(roster) return roster.players.find(p=>p.id===roster.active);
    try { name=cleanName(JSON.parse(localStorage.getItem(boardKey))?.name)||name; } catch {}
    const first={id:'original',name};
    localStorage.setItem(profileKey,JSON.stringify({active:first.id,players:[first]}));
    return first;
  }catch{
    document.querySelector('#saveNotice').hidden=false;
    return {id:'original',name};
  }
}
const playerKey=id=>id==='original'?originalKey:originalKey+'.'+id;
let activePlayer=initialPlayer();
let saveKey=playerKey(activePlayer.id);
const profileName=document.querySelector('#profileName');
profileName.textContent=activePlayer.name;

function selectPlayer(id,newName){
  if(!profilesDialog.open || !['ready','ended'].includes(mode)) return;
  try{
    const roster=readRoster();
    let player=roster.players.find(p=>p.id===id);
    if(newName!==undefined){
      if(!newName) throw Error('Enter a player name.');
      if(roster.players.some(p=>p.id!==id && p.name.toLowerCase()===newName.toLowerCase()))
        throw Error('That name is taken. Choose another name.');
      if(!id){
        player={id:crypto.randomUUID(),name:newName};
        roster.players.push(player);
      }else player.name=newName;
    }
    roster.active=player.id;
    localStorage.setItem(profileKey,JSON.stringify(roster));
    activePlayer=player;
  }catch(e){
    profileError.textContent=e.message.startsWith('Enter ') || e.message.startsWith('That ') ? e.message : 'Cannot save profiles. Check browser storage.';
    return;
  }
  profileName.textContent=activePlayer.name;
  saveKey=playerKey(activePlayer.id);
  progress=loadProgress();
  document.querySelector('#rewardToast').hidden=true;
  if(awardGoals()) saveProgress();
  refreshAccount();
  profilesDialog.close();
  reset();
  show('ready','Ridge Relay','','Start run');
  message.replaceChildren(...welcome.cloneNode(true).childNodes);
}
function editProfile(rename){
  profileForm.dataset.edit=rename?activePlayer.id:'';
  profileForm.querySelector('label').textContent=rename?'Rename player · past scores keep their original name':'New player';
  playerName.value=rename?activePlayer.name:'';
  document.querySelector('#savePlayer').textContent=rename?'Save':'Create';
  profileError.textContent='';
}
nameLabel.onclick=()=>{
  if(!['ready','ended'].includes(mode)) return;
  const list=document.querySelector('#players');
  list.replaceChildren();
  editProfile(false);
  profilesDialog.showModal();
  try{
    if(!notice.hidden) throw Error();
    for(const player of readRoster().players){
      const current=player.id===activePlayer.id;
      const row=document.createElement('div');
      const button=document.createElement('button');
      button.textContent=player.name;
      button.disabled=current;
      button.onclick=()=>selectPlayer(player.id);
      row.append(button);
      if(current){
        const rename=document.createElement('button');
        rename.textContent='Rename';
        rename.onclick=()=>{
          editProfile(!profileForm.dataset.edit);
          rename.textContent=profileForm.dataset.edit?'Cancel':'Rename';
          playerName.select();
        };
        row.append(rename);
      }
      list.append(row);
    }
  }catch{
    profileError.textContent='Profiles unavailable. Check browser storage before switching.';
  }
  profileForm.hidden=!list.children.length;
};
profileForm.onsubmit=event=>{
  event.preventDefault();
  selectPlayer(profileForm.dataset.edit,cleanName(playerName.value));
};
document.querySelector('#closeProfiles').onclick=()=>profilesDialog.close();
