export const fold = (s = '') => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export function moneyToCents(value) {
  if (typeof value === 'number') return Math.round(value * 100);
  let s = String(value ?? '').replace(/R\$|\s/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  if (!/^\d+(?:\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}
export function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const d = new Date(value + 'T12:00:00Z');
  return !isNaN(d.getTime()) && d.toISOString().slice(0,10) === value;
}
export function minutes(value) {
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [h,m] = value.split(':').map(Number); return h*60+m;
}
export function validateBooking(b) {
  if (!b || !/^[a-zA-Z0-9_-]{8,80}$/.test(b.id || '')) return 'Identificador inválido. Tente novamente.';
  if (!validDate(b.date)) return 'Informe uma data válida.';
  const start = minutes(b.time);
  if (start === null) return 'Informe o horário do serviço.';
  if (!Number.isInteger(b.duration) || b.duration < 5 || b.duration > 720 || start + b.duration > 1440) return 'Informe uma duração de 5 a 720 minutos, terminando no mesmo dia.';
  if (typeof b.description !== 'string' || !b.description.trim() || b.description.length > 2000) return 'Descreva o serviço em até 2000 caracteres.';
  if (!Number.isInteger(b.priceCents) || b.priceCents < 0 || b.priceCents > 100000000) return 'Informe um valor válido.';
  if (!b.staffId || typeof b.staffId !== 'string') return 'Selecione o profissional.';
  if (typeof b.client !== 'string' || !b.client.trim() || b.client.length > 100) return 'Informe o nome do cliente em até 100 caracteres.';
  return null;
}
export function parseComanda(text, staff = []) {
 const lines=text.split(/\r?\n/).map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean);
 const get=pattern=>{const line=lines.find(x=>pattern.test(x));return line?line.replace(pattern,'').trim():'';};
 const explicitDate=get(/^(?:data\s+do\s+servi[cç]o|agendamento)\s*[:\-]?\s*/i);const dateLines=lines.filter(x=>/\b\d{1,2}[\/-]\d{1,2}[\/-]\d{4}\b/.test(x));const rawDate=explicitDate||(dateLines.length===1&&!/emiss[aã]o|pagamento/i.test(dateLines[0])?dateLines[0]:'');const dm=rawDate.match(/\b(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})\b/);const date=dm?dm[3]+'-'+dm[2].padStart(2,'0')+'-'+dm[1].padStart(2,'0'):'';
 const timeRaw=get(/^(?:hor[aá]rio|hora)\s*[:\-]?\s*/i)||text;const tm=timeRaw.match(/\b([01]?\d|2[0-3])[:h]([0-5]\d)\b/);
 const employee=get(/^(?:profissional|funcion[aá]rio|cabeleireir[oa])\s*[:\-]?\s*/i);const matches=employee?staff.filter(s=>fold(s.name)===fold(employee)):[];
 const priceLabel=/^(?:valor(?:\s+total)?|total)\s*[:\-]?/i;const prices=lines.filter(l=>priceLabel.test(l));const currency=/R\$\s*:?\s*(\d[\d.,\s]*)/i;
 const standalone=lines.filter(l=>!/(?:sinal|entrada|desconto|troco|parcelas?|data|hora)/i.test(l)&&(/^(?:R\$\s*:?\s*|BRL\s*)?\d[\d.,\s]*(?:\s*reais)?$/i.test(l)&&/(?:R\$|BRL|reais|[.,]\s*\d{2}\s*$)/i.test(l)||currency.test(l)));
 const priceLine=prices.length?prices.length===1?prices[0]:null:standalone.length===1?standalone[0]:null;const priceRaw=priceLine?(priceLine.match(currency)?.[1]||priceLine.match(/(\d[\d.,\s]*)\s*(?:reais)?$/i)?.[1]):null;const priceCents=priceRaw?moneyToCents(priceRaw):null;
 const serviceLabel=/^(?:servi[cç]os?|descri[cç][aã]o)\s*[:\-]?\s*/i;let client=get(/^(?:cliente|nome(?:\s+do\s+cliente)?)\s*[:\-]\s*/i);
 const metadata=/^(?:cliente\b|nome\b|profissional\b|funcion[aá]rio\b|cabeleireir[oa]\b|data\b|hor[aá]rio\b|hora\b|agendamento\b|emiss[aã]o\b|valor\b|total\b|sinal\b|entrada\b|desconto\b|troco\b|dura[cç][aã]o\b)/i;
 const free=lines.map(l=>({original:l,text:serviceLabel.test(l)?l.replace(serviceLabel,'').trim():l.replace(currency,'').trim()})).filter(l=>l.text&&!metadata.test(l.original)&&!/^\s*(?:comanda(?:\s+do\s+sal[aã]o)?|sal[aã]o|recibo|ordem\s+de\s+servi[cç]o)\s*[#\d:.-]*\s*$/i.test(l.text)&&!/^\d[\d.,\s]*(?:reais)?$/i.test(l.text)&&!/^\d{1,2}[\/-]\d{1,2}(?:[\/-]\d{4})?$/.test(l.text)&&!/^\d{1,2}[:h]\d{2}$/.test(l.text));
 const hasLabeledService=lines.some(l=>serviceLabel.test(l));
 if(!client&&!hasLabeledService&&free.length>=2){const names=free.filter(l=>/^[\p{L}][\p{L}'’-]{1,79}$/u.test(l.text));if(names.length===1){client=names[0].text;free.splice(free.indexOf(names[0]),1);}}
 let description=free.map(l=>l.text).join('\n');
 if(hasLabeledService){const parts=[];let inside=false;for(const line of lines){if(serviceLabel.test(line)){inside=true;const value=line.replace(serviceLabel,'').trim();if(value)parts.push(value);continue;}if(metadata.test(line)||currency.test(line)||/^\d[\d.,\s]*$/.test(line)){inside=false;continue;}if(inside)parts.push(line);}description=parts.join('\n');}
 if(client&&client===client.toUpperCase())client=client.toLowerCase().replace(/(^|\s)(\p{L})/gu,(_,a,b)=>a+b.toUpperCase());
 const durationRaw=get(/^dura[cç][aã]o\s*[:\-]?\s*/i).match(/^(\d+)\s*(?:min|minutos)?$/i);
 return {date:validDate(date)?date:'',time:tm?tm[1].padStart(2,'0')+':'+tm[2]:'',client,description,staffId:matches.length===1?matches[0].id:'',priceCents,duration:durationRaw?Number(durationRaw[1]):30,employeeHint:employee,warnings:[...(!client?['Confira o nome do cliente; não foi possível identificá-lo com segurança.']:[]),...(!date&&lines.some(l=>/\b\d{1,2}[\/-]\d{1,2}\b/.test(l))?['A data está incompleta ou ambígua. Informe dia, mês e ano.']:[]),...(!durationRaw?['Duração de 30 minutos sugerida. Ajuste conforme o serviço.']:[])]};
}
