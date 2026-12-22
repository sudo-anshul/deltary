import {invoke,router,view} from '@forge/bridge'
import {mount} from './panel'
view.theme.enable().catch(()=>{})
mount(invoke,url=>router.open(url))
