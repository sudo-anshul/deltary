// Accept a single standalone policy. Never flatten a list, table or scoped exception.
function standalone(description){
  if(description?.type!=='doc'||!Array.isArray(description.content))return null
  let quote=''
  for(const block of description.content){
    if(block?.type!=='paragraph'||!Array.isArray(block.content??[]))return null
    let line=''
    for(const node of block.content??[]){
      if(node?.type!=='text'||typeof node.text!=='string'||node.content!=null)return null
      if(node.marks!=null&&(!Array.isArray(node.marks)||node.marks.some(m=>!['strong','em','underline','code','textColor','backgroundColor'].includes(m?.type))))return null
      line+=node.text
    }
    if(!line.trim())continue
    if(quote)return null
    quote=line.trim()
  }
  return quote||null
}
function parse(description){
  const quote=standalone(description)
  if(!quote)return null
  const formats=[
    ['returns', /^Accept returns (?:up to|for up to) (\d{1,3}) days?\.?$/i],
    ['uploads', /^Uploads?(?: must be|:) (?:at most|up to) (\d{1,3}) MB\.?$/i],
    ['trial', /^Free trial(?: lasts|:) (\d{1,3}) days?\.?$/i]
  ]
  for(const [kind,pattern] of formats){
    const match=pattern.exec(quote)
    if(!match)continue
    const days=Number(match[1])
    if(days>365 || String(days)!==match[1])return null
    return {kind,quote,op:kind==='trial'?'before':'through',days}
  }
  const m=/^Returns: (through|before) day (0|[1-9]\d{0,2})\.?$/i.exec(quote)
  return m&&Number(m[2])<=365?{quote,op:m[1].toLowerCase(),days:Number(m[2])}:null
}
function compareRules(a,b){
  const last=r=>r.days-(r.op==='before'?1:0)
  const x=last(a),y=last(b)
  if(x===y)return {count:0}
  return {first:Math.min(x,y)+1,last:Math.max(x,y),count:Math.abs(x-y),previous:x>y,current:y>x}
}
module.exports={standalone,parse,compareRules}
