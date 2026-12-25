const leaderboard = document.querySelector('#leaderboard');
const boardNotice = document.querySelector('#boardNotice');
const runRows = document.querySelector('#runRows');
function rankRuns(entries) {
  return entries.sort((a,b)=>b.score-a.score || b.distance-a.distance).slice(0,10);
}
function readBoard() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(boardKey));
  } catch {
    boardNotice.hidden = false;
  }
  const entries = Array.isArray(saved?.entries) ? saved.entries.filter(row =>
    cleanName(row?.name) && [row.score,row.coins,row.distance].every(value =>
      Number.isSafeInteger(value) && value >= 0)
  ) : [];
  return {entries:rankRuns(entries)};
}
let board = readBoard();

function saveBoard() {
  try {
    localStorage.setItem(boardKey,JSON.stringify(board));
    boardNotice.hidden = true;
  } catch {
    boardNotice.hidden = false;
  }
}
function recordFinish() {
  if(boardNotice.hidden) board = readBoard();
  const result = {name:run.name,score:scoreRun(),distance:Math.floor(run.distance),coins:run.coins};
  board.entries = rankRuns([...board.entries,result]);
  run.rank = board.entries.indexOf(result)+1;
  saveBoard();
}
function renderBoard() {
  runRows.replaceChildren();
  document.querySelector('#emptyBoard').hidden = board.entries.length>0;
  for(const [index,result] of board.entries.entries()){
    const row = runRows.insertRow();
    for(const value of [index+1,result.name,result.score.toLocaleString(),result.distance.toLocaleString()+' m',result.coins.toLocaleString()]){
      row.insertCell().textContent = value;
    }
  }
}

document.querySelector('#openBoard').onclick=()=>{
  if(boardNotice.hidden) board = readBoard();
  renderBoard();
  leaderboard.showModal();
  leaderboard.scrollTop = 0;
};
document.querySelector('#closeBoard').onclick=()=>leaderboard.close();
window.addEventListener('storage',event=>{
  if(event.key===boardKey && leaderboard.open){
    board=readBoard();
    renderBoard();
  }
});
