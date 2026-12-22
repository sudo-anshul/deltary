// Sequence slots are immutable. Competing actions must win the same slot.
// No mutable pointer can overwrite a newer promotion or report.
function journal(store,prefix,original){
  const key=n=>prefix+':event:'+n
  const cache=new Map()
  const get=n=>{
    if(!cache.has(n))cache.set(n,Promise.resolve(store.get(key(n))))
    return cache.get(n)
  }
  async function latest(){
    let lo=0,hi=1
    while(await get(hi)){lo=hi;hi*=2}
    while(hi-lo>1){
      const mid=Math.floor((lo+hi)/2)
      if(await get(mid))lo=mid
      else hi=mid
    }
    return lo?get(lo):{seq:0,type:'capture',base:original,current:original}
  }
  async function append(head,event){
    const seq=head.seq+1
    try{
      await store.set(key(seq),{...event,seq,at:new Date().toISOString()},{keyPolicy:'FAIL_IF_EXISTS'})
      return true
    }catch(error){
      if(await store.get(key(seq)))return false
      throw error
    }
  }
  async function page(head,cursor){
    const top=Number.isSafeInteger(cursor)&&cursor>=0?Math.min(cursor,head.seq):head.seq
    const bottom=Math.max(0,top-7)
    const list=await Promise.all(Array.from({length:top-bottom+1},(_,i)=>{
      const n=top-i
      return n?get(n):{seq:0,type:'capture',base:original,current:original}
    }))
    return {history:list.map(({seq,type,at,base,current,evidence})=>({
      seq,type,at:at||current.updated,base,current,...(evidence?{evidence}:{})
    })),older:bottom>0?bottom-1:null}
  }
  // Reports for a confirmation are contiguous until promotion or a new confirmation.
  async function contains(head,id,summary){
    for(let n=head.seq;n>0;n--){
      const event=await get(n)
      if(event.type!=='report')break
      if(event.reportId?event.reportId===id:summary(event.evidence))return true
    }
    return false
  }
  return {latest,append,page,contains}
}
module.exports={journal}
