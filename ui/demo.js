import {mount} from './panel'
import {service} from '../src/service'
const form=document.querySelector('form'),input=document.querySelector('input')
let version=0,quote=input.value
const db=new Map()
const review=service({read:async()=>({viewer:'demo',issue:{id:'17',key:'STORE-17',fields:{updated:String(version),description:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text:quote}]}]}}}}),store:{get:k=>db.get(k),set:(k,v,options)=>{if(db.has(k)&&options?.keyPolicy==='FAIL_IF_EXISTS')throw Error();db.set(k,v)}}})
const refresh=mount((action,p)=>review(action,'STORE-17',p.revision,p.report))
form.onsubmit=e=>{e.preventDefault();version++;quote=input.value;refresh()}
form.onreset=()=>{version=0;quote=input.defaultValue;db.clear();refresh()}
