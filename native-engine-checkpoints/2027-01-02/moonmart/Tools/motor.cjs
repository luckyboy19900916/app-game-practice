/* Two seamless mechanical/road sound effects. No sample material. */
const fs=require('fs'),rate=48000,N=rate*4;
let seed=130886;
const noise=()=>2*((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)-1;
const noiseTrack=Float32Array.from({length:N},noise);
function low(f){
 let x=0,k=1-Math.exp(-2*Math.PI*f/rate),a=new Float32Array(N);
 for(let i=-30000;i<N;i++){x+=k*(noiseTrack[(i+N)%N]-x);if(i>=0)a[i]=x}
 return a
}
function write(n,fn){
 const b=Buffer.alloc(44+2*N);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(2*N,40);
 for(let i=0;i<N;i++){let t=i/rate;b.writeInt16LE(Math.round(23500*Math.tanh(fn(i,t,Math.PI*2*t))),44+i*2)}
 fs.writeFileSync('Art/'+n+'.wav',b)
}
const a=low(47),b=low(219),c=low(780),d=low(4500),e=low(10500);
write('cabengine',(i,t,q)=>{
 const u=q*26+.19*Math.sin(2*q)+.048*Math.sin(6.5*q);
 const pulse=1+.39*Math.cos(u)+.13*Math.sin(2*u);
 return .15*Math.cos(2*u)+.097*Math.sin(u+.21)+.052*Math.sin(4*u)+.04*Math.cos(5*u+.37)+.056*Math.sin(3*u+.5)+pulse*(1.28*(b[i]-a[i])+.35*(c[i]-b[i]))+.019*Math.cos(12*u)
});
write('cabwater',(i,t,q)=>(.78+.09*Math.cos(q*2.5)+.12*Math.cos(q*.75)+.07*Math.sin(q*8.25))*(.34*(d[i]-c[i])+.19*(e[i]-c[i])+.56*(c[i]-a[i])+.05*noiseTrack[i]));
