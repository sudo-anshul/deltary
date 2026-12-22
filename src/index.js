import {chat} from '@forge/llm'
import {suggest} from './suggest'
import api,{route} from '@forge/api'
import {kvs} from '@forge/kvs'
import Resolver from '@forge/resolver'
import {service} from './service'

const review=service({authenticate:require('./attestor').validate,proposal:description=>suggest(description,chat),store:kvs,read:async key=>{
  const jira=api.asUser()
  const [me,item]=await Promise.all([
    jira.requestJira(route`/rest/api/3/myself`),
    jira.requestJira(route`/rest/api/3/issue/${key}?fields=description,updated`)
  ])
  if(!me.ok||!item.ok)throw Error('Unavailable')
  return {viewer:(await me.json()).accountId,issue:await item.json()}
}})
const resolver=new Resolver()
for(const name of ['read','capture','confirm','promote','history','importReport','suggest']){
  resolver.define(name,({context,payload})=>review(name,context.extension?.issue?.key,payload?.revision,payload?.report))
}
export const handler=resolver.getDefinitions()
export const compare=payload=>review('tool',payload?.issueKey)
