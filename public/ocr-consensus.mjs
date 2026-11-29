const key=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const tokens=s=>s.match(/[\p{L}\d]+/gu)||[];
function winner(items){const counts=new Map();for(const v of items)counts.set(v,(counts.get(v)||0)+1);return [...counts].sort((a,b)=>b[1]-a[1])[0]||['',0];}
export function consensusLine(values){
 const lines=values.map(s=>String(s||'').trim()).filter(Boolean);if(!lines.length)return '';
 const decimals=lines.map(s=>{if(s.replace(/\d|[\s.,:$]/g,'').length>5)return '';const m=s.match(/(\d[\d ]*[.,]\s*\d{2})\s*$/);return m?m[1].replace(/\s/g,'').replace(',','.'):'';}).filter(Boolean);
 const [amount,votes]=winner(decimals);if(votes>=2&&votes>=Math.ceil(lines.length/3))return 'R$ '+amount.replace('.',',');
 const [normalized]=winner(lines.map(key));const exact=lines.filter(s=>key(s)===normalized).sort((a,b)=>(a.match(/[^\p{L}\d\s]/gu)||[]).length-(b.match(/[^\p{L}\d\s]/gu)||[]).length||tokens(a).length-tokens(b).length);const base=exact[0]||lines[0];
 const arrays=lines.map(tokens).filter(x=>x.length);const [lengthKey]=winner(arrays.map(a=>String(a.length)));const length=Number(lengthKey);const aligned=arrays.filter(a=>a.length===length);if(length>1&&length<=30){const selected=[];let supported=true;for(let i=0;i<length;i++){const [word,count]=winner(aligned.map(a=>a[i].toUpperCase()));if(count<2)supported=false;selected.push(word);}const fused=selected.join(' ');if(supported&&key(fused)!==key(base))return fused;}
 return base;
}
export function combineReadings(readings){const [count]=winner(readings.map(r=>String(r.length)));const selected=readings.filter(r=>r.length===Number(count));if(!selected.length)return '';return Array.from({length:Number(count)},(_,i)=>consensusLine(selected.map(r=>r[i]))).join('\n');}
