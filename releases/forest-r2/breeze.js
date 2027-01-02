// Four live fronts. Each retiring front keeps its own clock and leaf seed.
// Pulses < 90 ms apart merge before their 350 ms onset. That leaves at
// most four simultaneous tails during the 340 ms crossfade.
export const FADE=.34;
export function enqueue(live,tails,dir,t,strength){
  if(live.length && t-live.at(-1).startTime<.09)live.pop();
  if(live.length===4){
    const old=live.shift();
    tails.push({...old,base:old.strength,end:t+FADE});
  }
  live.push({dir,startTime:t,strength});
}
export function mix(live,tails,t,field){
  field.length=0;
  for(let i=tails.length-1;i>=0;i--){
    const g=tails[i],k=Math.min(1,(g.end-t)/FADE);
    if(k<=0){tails.splice(i,1);continue}
    g.strength=g.base*k*k*(3-2*k);
  }
  for(const g of tails)field.push(g);
  for(const g of live)field.push(g);
  return field;
}
