const {request}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  if(process.stdin.isTTY)process.stdin.setRawMode(true);
  process.stdin.resume();
  console.log('Ready for hidden test configuration');
  const config=await new Promise(resolve=>{let text='';process.stdin.on('data',function read(chunk){text+=chunk;if(/[\r\n]/.test(text)){process.stdin.off('data',read);process.stdin.pause();resolve(JSON.parse(text.trim()));}})});
  const client=await request.newContext({baseURL:'http://127.0.0.1:5173'});
  const api=async(path,method='GET',data)=>{const r=await client.fetch('/api/'+path,{method,data});return {status:r.status(),body:await r.json()};};
  const staff=[];const bookings=[];const checks=[];
  const pass=text=>{checks.push(text);console.log('PASS '+text);};
  const date='2094-06-01', next='2094-06-02', suffix=Date.now();
  try {
    await client.get('/signin-with-chatgpt?return_to=/');
    assert.equal((await api('management','POST',{pin:config.pin})).status,200,'unlock local management');
    for(const label of ['A','B','Archived']){const r=await api('catalog','POST',{kind:'staff',name:'Pagination '+label+' '+suffix,specialty:'Teste local',color:'#50148C'});assert.equal(r.status,200);staff.push(r.body.id);}
    for(let i=0;i<105;i++){
      const totalMinutes=i<103?i*5:600;
      const body={id:crypto.randomUUID(),date:i===104?next:date,time:String(Math.floor(totalMinutes/60)).padStart(2,'0')+':'+String(totalMinutes%60).padStart(2,'0'),duration:5,description:'Serviço livre '+suffix,client:i===100?'JOÃO UNICO '+suffix:'Cliente '+i+' '+suffix,staffId:i===103?staff[1]:staff[0],priceCents:5000,override:true};
      const r=await api('appointments','POST',body);assert.equal(r.status,201,JSON.stringify(r.body));bookings.push(body);
    }
    const period='from='+date+'&to=2094-06-07';
    let r=await api('data?'+period+'&date='+date+'&staff='+staff[0]);
    assert.equal(r.status,200);assert.equal(r.body.appointments.length,103);assert.equal(r.body.hasMore,false);assert.deepEqual(r.body.summary,{pendingCount:103,expectedCents:515000,visibleCount:103});assert.deepEqual(r.body.calendarDates,[date,next]);pass('Agenda entrega todos os 103 registros do dia sem paginação');
    r=await api('data?'+period+'&date='+date+'&staff='+staff[0]+'&page=1');assert.equal(r.body.appointments.length,103);assert.equal(r.body.hasMore,false);assert.equal(r.body.summary.visibleCount,103);pass('Parâmetro antigo de página não corta a agenda diária');
    r=await api('data?'+period+'&date='+next+'&staff='+staff[0]);assert.equal(r.body.appointments.length,1);assert.equal(r.body.summary.visibleCount,1);pass('Dia posterior não fica vazio por paginação dos dias anteriores');
    r=await api('data?'+period+'&date='+date+'&staff='+staff[1]);assert.equal(r.body.appointments.length,1);assert.equal(r.body.appointments[0].staffId,staff[1]);pass('Filtro por profissional é aplicado antes da paginação');
    r=await api('data?'+period+'&date='+date+'&staff='+staff[0]+'&q='+encodeURIComponent('joão unico '+suffix));assert.equal(r.body.appointments.length,1);assert.equal(r.body.summary.visibleCount,1);pass('Busca com acentos e caixa diferente encontra reserva além da primeira página');
    r=await api('availability?date='+date+'&staff='+staff[0]);assert.equal(r.status,200);assert.equal(r.body.busy.length,103);assert.deepEqual(Object.keys(r.body.busy[0]).sort(),['date','duration','id','staffId','time']);pass('Disponibilidade contém todas as ocupações e não expõe cliente/serviço/valor');
    const cancelled=bookings[103];assert.equal((await api('appointments','PATCH',{id:cancelled.id,version:1,action:'cancel'})).status,200);
    r=await api('data?'+period+'&mode=history&staff='+staff[1]+'&state=cancelled&q='+encodeURIComponent('Cliente 103 '+suffix));assert.equal(r.body.appointments.length,1);assert.equal(r.body.appointments[0].id,cancelled.id);assert.equal(r.body.summary.visibleCount,1);pass('Histórico combina situação, profissional e busca antes da paginação');
    for(const b of bookings.filter(b=>b.staffId===staff[0]&&b.date===date))assert.equal((await api('appointments','PATCH',{id:b.id,version:1,action:'cancel'})).status,200);
    r=await api('data?'+period+'&mode=history&staff='+staff[0]+'&state=cancelled');assert.equal(r.body.appointments.length,100);assert.equal(r.body.hasMore,true);const firstIds=new Set(r.body.appointments.map(b=>b.id));
    r=await api('data?'+period+'&mode=history&staff='+staff[0]+'&state=cancelled&page=1');assert.equal(r.body.appointments.length,3);assert.equal(r.body.hasMore,false);assert.ok(r.body.appointments.every(b=>!firstIds.has(b.id)));pass('Histórico mantém paginação independente de 100 mais 3 registros, sem duplicação');
    const archived={...bookings[0],id:crypto.randomUUID(),staffId:staff[2]};assert.equal((await api('appointments','POST',archived)).status,201);bookings.push(archived);assert.equal((await api('appointments','PATCH',{id:archived.id,version:1,action:'cancel'})).status,200);assert.equal((await api('catalog','DELETE',{kind:'staff',id:staff[2]})).status,200);r=await api('appointments','PATCH',{id:archived.id,version:2,action:'restore',override:true});assert.equal(r.status,400);assert.match(r.body.error,/arquivado/);pass('Recuperação rejeita profissional arquivado');
    await api('management','DELETE',{});
    r=await api('availability?date=2000-01-01&staff='+staff[0]);assert.equal(r.status,403);pass('Disponibilidade histórica continua protegida após bloquear gestão');
    console.log('Passed '+checks.length+' regression checks');
  } finally {
    // Synthetic local records remain cancelled, never alter team roles or opening hours.
    await api('management','POST',{pin:config.pin}).catch(()=>{});
    for(const b of bookings)await api('appointments','PATCH',{id:b.id,version:1,action:'cancel',reason:'Limpeza de teste de paginação'}).catch(()=>{});
    for(const id of staff)await api('catalog','DELETE',{kind:'staff',id}).catch(()=>{});
    await api('management','DELETE',{}).catch(()=>{});await client.dispose();
  }
})().catch(error=>{console.error(error);process.exitCode=1});
