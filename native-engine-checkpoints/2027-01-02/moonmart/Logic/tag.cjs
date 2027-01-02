/* Stochastic collar tags and paws on damp paving, mono game cue. */
const fs=require('fs'),rate=48000,N=rate*2;
const b=Buffer.alloc(44+2*N);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(N*2,40);
let s=3369;
const r=()=>2*((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296)-1;
const x=new Float32Array(N);
for(const z of [.09,.15,.24,.29,.45,.50,.6,.8,.885,1.18,1.24]){
 const f=2750+r()*590,g=.063+r()*.03;
 for(let i=0;i<7900;i++){
   const t=i/rate,a=2*Math.PI*f*t;
   x[Math.floor(z*rate)+i]+=g*Math.min(1,1260*t)*Math.exp(-t*36)*(Math.sin(a)+.48*Math.sin(1.359*a)+.17*Math.sin(2.37*a)+r()*.22);
 }
}
for(const z of [.05,.13,.495,.533,.827,.874]){
 let lo=0,hi=0;
 for(let i=0;i<5200;i++){
   const t=i/rate,v=r();lo+=.04*(v-lo);hi+=.28*(v-hi);
   x[Math.floor(z*rate)+i]+=Math.min(1,702*t)*Math.exp(-t*38)*(.86*lo+.22*hi+.17*Math.cos(790*t));
 }
}
for(let i=0;i<N;i++)b.writeInt16LE(Math.round(29000*Math.tanh(1.9*x[i])),44+2*i);
fs.writeFileSync(require('path').join(__dirname,'Data/S_MoonCollar.wav'),b);
