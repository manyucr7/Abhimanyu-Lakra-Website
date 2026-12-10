(() => {
  'use strict';
  const clock=document.getElementById('clock');
  const london=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  function updateClock(){clock.textContent=london.format(new Date());}
  updateClock();setInterval(updateClock,30000);

  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const fine=matchMedia('(hover: hover) and (pointer: fine)');
  const hero=document.querySelector('.hero');
  hero.addEventListener('pointermove',e=>{
    if(motion.matches||!fine.matches)return;
    const bounds=hero.getBoundingClientRect();
    hero.style.setProperty('--code-x',((e.clientX-bounds.left)/bounds.width-.5)*17+'px');
    hero.style.setProperty('--code-y',((e.clientY-bounds.top)/bounds.height-.5)*12+'px');
  });
  hero.addEventListener('pointerleave',()=>{hero.style.removeProperty('--code-x');hero.style.removeProperty('--code-y');});
  if('IntersectionObserver' in window){
    const reveals=new IntersectionObserver(entries=>{
      for(const e of entries){
        if(!e.isIntersecting)continue;
        if(!motion.matches)e.target.classList.add('arrived');
        reveals.unobserve(e.target);
      }
    },{threshold:.12});
    document.querySelectorAll('.section-heading,.project,.timeline article,.portrait,.arcade-layout>div').forEach(el=>reveals.observe(el));
  }
  for(const cover of document.querySelectorAll('.cover')){
    cover.addEventListener('pointermove',e=>{
      if(motion.matches||!fine.matches)return;
      const rect=cover.getBoundingClientRect();
      cover.style.setProperty('--ry',((e.clientX-rect.left)/rect.width-.5)*6+'deg');
      cover.style.setProperty('--rx',((e.clientY-rect.top)/rect.height-.5)*-6+'deg');
    });
    cover.addEventListener('pointerleave',()=>{cover.style.removeProperty('--rx');cover.style.removeProperty('--ry');});
  }

  const wins=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const cells=[];
  const board=document.querySelector('.board');
  const status=document.getElementById('game-status');
  const difficulty=document.getElementById('difficulty');
  const squares=Array(9).fill('');
  let state='human',timer;
  function winningLine(position){return wins.find(([a,b,c])=>position[a]&&position[a]===position[b]&&position[b]===position[c]);}
  function available(position){return position.flatMap((mark,i)=>mark?[]:[i]);}
  function score(position,turn,depth){
    const line=winningLine(position);
    if(line)return position[line[0]]==='O'?10-depth:depth-10;
    const moves=available(position);
    if(!moves.length)return 0;
    const scores=moves.map(i=>{
      position[i]=turn;
      const result=score(position,turn==='O'?'X':'O',depth+1);
      position[i]='';
      return result;
    });
    return turn==='O'?Math.max(...scores):Math.min(...scores);
  }
  function pick(moves){return moves[Math.floor(Math.random()*moves.length)];}
  function chooseMove(){
    const open=available(squares);
    if(difficulty.value==='casual'){
      for(const mark of ['O','X']){
        for(const i of open){
          const next=squares.slice();next[i]=mark;
          if(winningLine(next)&&(mark==='O'||Math.random()<.75))return i;
        }
      }
      return pick(open);
    }
    const values=open.map(i=>{const next=squares.slice();next[i]='O';return score(next,'X',1);});
    return pick(open.filter((_,n)=>values[n]===Math.max(...values)));
  }
  function draw(){
    const line=winningLine(squares);
    if(line||!available(squares).length)state='over';
    cells.forEach((button,i)=>{
      const mark=squares[i];
      button.textContent=mark;button.dataset.mark=mark;
      button.setAttribute('aria-label','Row '+(1+Math.floor(i/3))+', column '+(1+i%3)+', '+(mark||'empty'));
      button.setAttribute('aria-disabled',String(state!=='human'||Boolean(mark)));
      button.classList.toggle('win',Boolean(line?.includes(i)));
    });
    let message=state==='human'?'Your move':'Computer’s move…';
    if(state==='over')message=line?(squares[line[0]]==='X'?'You win!':'Computer wins'):'It’s a draw';
    status.textContent=message;
  }
  function play(i){
    if(state!=='human'||squares[i])return;
    squares[i]='X';state='computer';draw();
    if(state==='over')return;
    timer=setTimeout(()=>{squares[chooseMove()]='O';state='human';draw();},360);
  }
  function restart(){clearTimeout(timer);squares.fill('');state='human';draw();}
  for(let i=0;i<9;i++){
    const button=document.createElement('button');
    button.type='button';button.className='cell';button.addEventListener('click',()=>play(i));
    button.addEventListener('keydown',e=>{
      const offset={ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3}[e.key];
      if(offset){e.preventDefault();cells[(i+offset+9)%9].focus();}
    });
    cells.push(button);board.append(button);
  }
  document.getElementById('new-game').addEventListener('click',restart);
  difficulty.addEventListener('change',restart);
  restart();
})();
