import {readFile} from 'node:fs/promises';
import {setTimeout as wait} from 'node:timers/promises';
import {findStartNode,executeStep} from './services/botExecutor.mjs';
import {validate} from './services/flow.mjs';
import {sandbox} from './services/payment.mjs';

const flow=validate(JSON.parse(await readFile(process.argv[2]||'examples/workshop.json','utf8')));
const token=process.env.TELEGRAM_BOT_TOKEN;
if(!token) throw Error('Задайте TELEGRAM_BOT_TOKEN в окружении');
async function api(method,params){
 const response=await fetch(`https://api.telegram.org/bot${token}/${method}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(params)});
 const data=await response.json();
 if(!data.ok) throw Error(`Telegram: ${method}, код ${data.error_code}`);
 return data.result;
}
const sessions=new Map();
let offset=0;
async function handle({chat,text}){
 if(chat.type!=='private' || !text)return;
 const previous=sessions.get(chat.id);
 let id;
 if(text==='/start') id=findStartNode(flow.nodes).id;
 else if(previous){
   const node=flow.nodes.find(n=>n.id===previous);
   let action=text;
   if(node.data.payment){
     const status=sandbox.present(node.data.payment).choices[text];
     if(!['paid','pending','failed'].includes(status))return;
     action=`__payment:${status}__`;
   } else if(!node.data.keyboard?.flat().includes(text))return;
   id=executeStep(previous,action,flow.nodes,flow.edges).nextNodeId;
 }
 for(let hops=0;id && hops<100;hops++){
   const {data}=flow.nodes.find(n=>n.id===id);
   if(data.delay_seconds)await wait(data.delay_seconds*1000);
   const order=data.payment && sandbox.present(data.payment);
   const keyboard=order?Object.keys(order.choices).map(k=>[k]):data.keyboard;
   await api('sendMessage',{chat_id:chat.id,text:[data.message,order?.text].filter(Boolean).join('\n'),reply_markup:keyboard?.length?{keyboard,resize_keyboard:true}:{remove_keyboard:true}});
   if(keyboard?.length){sessions.set(chat.id,id);return;}
   sessions.delete(chat.id);
   id=executeStep(id,'__auto__',flow.nodes,flow.edges).nextNodeId;
 }
}
await api('getMe',{});
for(;;){
 const updates=await api('getUpdates',{offset,timeout:25,allowed_updates:['message']});
 for(const update of updates){
   if(update.message)await handle(update.message);
   offset=update.update_id+1;
 }
}
