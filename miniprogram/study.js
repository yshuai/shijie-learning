// Shared by the standalone site and the WeChat client. Keep data portable:
// the Flutter client replays the same small event format in lib/academy.dart.
const Study = (() => {
 const data = typeof Syllabus !== 'undefined' ? Syllabus : require('./catalog')
 const tracks=data.tracks, units=[], topics=[], items=[]
 const map = list=>Object.fromEntries(list.map(x=>[x.id,x]))
 for (const tr of tracks) for(const u of tr.units) {
   units.push(u)
   for(const t of u.topics) {
    topics.push(t)
    items.push(...t.items)
   }
 }
 const track=map(tracks), unit=map(units), topic=map(topics), item=map(items), prompt=map(data.prompts), proof=map(data.proofs)
 const parent=id=>id.split('.').slice(0,-1).join('.')
 const day=at=>{const d=new Date(at);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000}
 const periods=[1,3,7,14,30,60]
 const causes=['概念混淆','漏看条件','推理断步','计算或拼写','拿不准，猜的']
 const key='shijie.study.v1'
 const blank=()=>({format:key,events:[],marks:[],proofs:[],notes:{},writing:{},hints:{},checks:{},current:'',scope:'',goal:5})
 const normalize=(s,words=false)=>String(s).trim().replace(/[！-～]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248))
  .replace(/[−–﹣]/g,'-').replace(/(\d)\s+(?=\d)/g,'$1·').replace(/\s+/g,words?' ':'').toLowerCase()
  .replace(/^([+-]?)\./,'$10.')
  .replace(/^\+(\d)/,'$1').replace(/^(-?\d+)\.0+(?=$|[^\d.])/,'$1').replace(/^(-?\d+\.\d*?[1-9])0+(?=$|[^\d.])/,'$1')
 const correct=(q,value)=>{
  if(q.options.length)return q.answers.includes(value)
  const words=q.id.includes('.english.')
  return q.answers.some(a=>normalize(a,words)===normalize(value,words))
 }
 const shuffle=list=>{
  const a=[...list]
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const temp=a[i];a[i]=a[j];a[j]=temp}
  return a
 }
 function signals(text) {
   return data.rubric.map(r=>{
    const match=r.markers.find(m=>{
      let pos=text.indexOf(m)
      while(pos>=0){
       const tail=text.slice(pos+m.length).split(/[。！？；\n.!?;]/)[0]
       if(tail.replace(/[^\u3400-\u9fffA-Za-z0-9]/g,'').length>=3)return true
       pos=text.indexOf(m,pos+m.length)
      }
      return false
    })
    return {...r,match:match||''}
   })
 }
 function validate(source) {
  const has=(m,id)=>typeof id==='string' && Object.prototype.hasOwnProperty.call(m,id)
  const check=value=>{if(!value) throw new Error('文件格式、题目编号或内容不符合拾阶学习档案 v1。')}
  const str=(s,n)=>typeof s==='string'&&s.length<=n
  const whole=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max
  const d=blank()
  check(source && source.format===key && [3,5,10,15,20].includes(source.goal))
  check(source.scope==='' || has(track,source.scope))
  check(source.current==='' || has(topic,source.current))
  d.goal=source.goal; d.scope=source.scope; d.current=source.current
  const list=(arr,dictionary)=>{
    check(Array.isArray(arr)&&arr.length<=Object.keys(dictionary).length&&arr.every(id=>has(dictionary,id)))
    return [...new Set(arr)]
  }
  d.marks=list(source.marks,topic);d.proofs=list(source.proofs,proof)
  const checks=source.checks===undefined?{}:source.checks
  check(checks&&typeof checks==='object'&&!Array.isArray(checks))
  for(const id of Object.keys(checks)){
   check(has(track,id)&&Array.isArray(checks[id])&&checks[id].length<=track[id].units.length)
   d.checks[id]=checks[id].map((e,i)=>{
    const u=track[id].units[i]
    check(e&&u.id===e.id&&(e.input===''||u.check.options.includes(e.input))&&typeof e.sure==='boolean'&&(!e.sure||e.input!==''))
    return {id:e.id,input:e.input,sure:e.sure}
   })
  }
  check(Array.isArray(source.events)&&source.events.length<=6000)
  for (const e of source.events){
   check(e&&has(item,e.id)&&whole(e.at,4102444800000)&&str(e.input,160)&&e.input.trim()&&typeof e.hint==='boolean'&&typeof e.sure==='boolean'&&(e.cause===''||causes.includes(e.cause)))
   const q=item[e.id]
   check(!q.options.length||q.options.includes(e.input))
   d.events.push({id:e.id,at:e.at,input:e.input,hint:e.hint,sure:e.sure,cause:e.cause})
  }
  for(const field of ['notes','writing','hints']){
   const dict=source[field]
   check(dict&&typeof dict==='object'&&!Array.isArray(dict))
   for(const id of Object.keys(dict)) {
    const v=dict[id]
    if(field==='notes'){
     check(has(topic,id)&&str(v,800));d.notes[id]=v
    } else if(field==='hints'){
     check(has(item,id)&&whole(v,50000));d.hints[id]=v
    } else {
     check(has(prompt,id)&&v&&str(v.text,2500))
     d.writing[id]={text:v.text,ticks:list(v.ticks,map(data.rubric))}
    }
   }
  }
  return d
 }
 function diagnostic(d,id){
  const tr=track[id],log=d.checks[id]||[]
  const list=log.map(e=>{
    const u=unit[e.id],q=u.check,t=topic[q.topic]
    const ok=e.input===q.options[0]
    const rank=ok?(e.sure?4:3):e.input===''?2:e.sure?0:1
    return {u,q,t,e,ok,rank,label:['有把握却答错','答错','暂时不会','答对但没把握','有把握且答对'][rank]}
  }).sort((a,b)=>a.rank-b.rank)
  return {list,at:log.length,full:tr.units.length===log.length,next:tr.units[log.length],right:list.filter(r=>r.ok).length,skip:list.filter(r=>!r.e.input).length,blind:list.filter(r=>r.rank===0).length}
 }
 function probe(d,id,input,sure){
   const u=diagnostic(d,id).next
   if(!u||!(input===''||u.check.options.includes(input)))throw new Error('无效的摸底答案')
   if(!d.checks[id])d.checks[id]=[]
   d.checks[id].push({id:u.id,input,sure:!!input&&!!sure})
 }
 function applyAttempt(row,e){
   const when=day(e.at),ok=correct(row.q,e.input)
   const own=ok&&!e.hint&&row.blocked!==when
   const reset=!ok||e.hint, advance=own&&(!row.level||when>=row.due)
   if(reset){
     row.level=0;row.due=when+1;row.blocked=when
     if(!ok)row.wrong++
   }else if(advance){
     row.level=Math.min(periods.length,row.level+1)
     row.due=when+periods[row.level-1]
   }
   row.last={...e,ok,own}
   return reset||advance
 }
 // Keep the attempts that changed the schedule plus the last answer. A burst
 // of same-day retries must never evict the failed attempt that blocked them.
 function compact(events){
   const group=new Map()
   events.forEach((e,i)=>{
     if(!group.has(e.id))group.set(e.id,{q:item[e.id],level:0,blocked:-1,wrong:0,steps:[],all:[]})
     const row=group.get(e.id)
     row.all.push(i)
     if(applyAttempt(row,e))row.steps.push(i)
   })
   const budget=Math.min(14,Math.max(1,Math.floor(5500/group.size)))
   const keep=new Set()
   for(const {steps,all} of group.values()){
     const last=all[all.length-1]
     if(steps[steps.length-1]!==last)steps.push(last)
     for(const i of all.length<=budget?all:steps.slice(-budget))keep.add(i)
   }
   return events.filter((_,i)=>keep.has(i))
 }
 // Only two independent answers to two different questions clear a topic.
 // An assisted answer or any error locks that question until the next day.
 function view(d,now=Date.now()){
  const today=day(now)
  const rows = items.map(q=>{
   const t=topic[parent(q.id)],u=unit[parent(t.id)]
   return {q,t,u,tr:track[parent(u.id)],level:0,due:0,blocked:-1,last:null,wrong:0}
  })
  const by=Object.fromEntries(rows.map(row=>[row.q.id,row]))
  const seen=new Set(),good=new Set()
  let totalWrong=0, confidentWrong=0, independent=0
  for (const e of d.events){
   const row=by[e.id],when=day(e.at)
   applyAttempt(row,e)
   const {ok,own}=row.last
   if(!ok){totalWrong++;if(e.sure)confidentWrong++}
   if(own) independent++
   if(when===today){seen.add(e.id);if(own)good.add(e.id)}
  }
  for(const r of rows){
    r.ready=!!r.last && today>=r.due
    r.repair=!!r.last && !r.level
    r.wait=r.repair && !r.ready
    r.label=!r.last?'未练习':r.ready?'今日复习':r.repair?(r.last.ok?'明日再测':'待订正'):r.level>=2?'已巩固':'独立答对'
  }
  const progress={}
  for(const t of topics){
    const pair=t.items.map(q=>by[q.id])
    const score=pair.filter(r=>r.level>0).length
    const touched=pair.filter(r=>r.last).length
    const stable=pair.every(r=>r.level>=2)
    const next=pair.find(r=>r.ready)||pair.find(r=>!r.last)||pair.find(r=>r.repair)||pair[0]
    progress[t.id]={score,touched,stable,next,pass:score===2}
  }
  const stats={}
  for(const u of units){
   const pass=u.topics.filter(t=>progress[t.id].pass).length, target=Math.ceil(u.topics.length*0.8)
   const visited=u.topics.some(t=>progress[t.id].touched)
   stats[u.id]={pass,target,visited,done:pass>=target}
  }
  const due=rows.filter(r=>r.ready).sort((a,b)=>a.due-b.due||Number(b.repair)-Number(a.repair))
  const repairs=rows.filter(r=>r.repair).sort((a,b)=>Number(b.last.sure)-Number(a.last.sure)||b.last.at-a.last.at)
  const inside=r=>!d.scope||r.tr.id===d.scope
  const active=topic[d.current], here=active&&progress[d.current]
  const work=rows.filter(inside)
  const recommended=tracks.filter(tr=>!d.scope||tr.id===d.scope).map(tr=>diagnostic(d,tr.id)).filter(m=>m.full).reduce((all,m)=>all.concat(m.list),[]).sort((a,b)=>a.rank-b.rank).find(r=>r.rank<4&&!progress[r.t.id].touched)
  const next=due.find(inside)||(here&&inside(here.next)&&!here.next.last&&here.next)
   ||work.find(r=>!r.last&&progress[r.t.id].touched)||(recommended&&progress[recommended.t.id].next)||work.find(r=>!r.last)||repairs.find(inside)||work.slice().sort((a,b)=>a.due-b.due)[0]
  return {today,by,rows,progress,stats,due,repairs,next,seen:seen.size,good:good.size,independent,totalWrong,confidentWrong,
   pass:topics.filter(t=>progress[t.id].pass).length,stable:topics.filter(t=>progress[t.id].stable).length,completed:units.filter(u=>stats[u.id].done).length}
 }
 function submit(d,id,input,hint,sure,at=Date.now()){
  const q=item[id]
  if(!q||typeof input!=='string'||!input.trim()||input.length>160||(q.options.length&&!q.options.includes(input))) throw new Error('请先填写答案')
  const e={id,input:input.trim(),at,hint:!!hint||d.hints[id]===day(at),sure:!!sure,cause:''}
  d.current=parent(id)
  d.events.push(e)
  delete d.hints[id]
  if(d.events.length>6000)d.events=compact(d.events)
  return view(d,at).by[id]
 }
 function diagnosis(q,input) {
   if(Object.prototype.hasOwnProperty.call(q.traps,input))return q.traps[input]
   if(q.options.length||correct(q,input))return ''
   const words=q.id.includes('.english.')
   const err=normalize(input,words)
   const key=Object.keys(q.traps).find(value=>normalize(value,words)===err)
   if(key)return q.traps[key]
   if(words&&q.answers.some(a=>normalize(a)===normalize(input)))return '检查单词之间的空格，按英语短语的正常写法分词。'
   return ''
 }
 function feedback(r,now=Date.now()){
  const e=r.last,days=Math.max(0,r.due-day(now))
  const follow=days?'安排在 '+days+' 天后复习。':'可以开始独立复习。'
  if(!e.ok) return {title:e.sure?'很有把握，仍有偏差':'这一步需要回看',body:(diagnosis(r.q,e.input)||r.t.hint)+' 即时重做算订正，明天再独立检验。'}
  if(!e.own) return {title:e.hint?'借助提示答对':'已订正',body:'这次已记录为练习。明天不看提示再答一次，才能独立通过。'}
  return {title:r.level>1?'复习通过':'独立答对',body:(e.sure?'':'这次拿不准但答对了，试着复述理由。')+follow}
 }
 return {data,tracks,units,topics,items,track,unit,topic,item,prompt,proof,parent,day,periods,causes,key,blank,normalize,correct,shuffle,signals,validate,view,submit,feedback,diagnosis,diagnostic,probe}
})()
if(typeof module!=='undefined') module.exports=Study
