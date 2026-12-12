import React,{useState,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import ReactFlow,{Background,Controls,Handle,Position,addEdge,applyEdgeChanges,applyNodeChanges} from 'reactflow';
import 'reactflow/dist/style.css';
import './style.css';
import sample from './examples/workshop.json';
import {ChatSimulator} from './components/ChatPreview';
import {validate} from './services/flow.mjs';

const storage='botflow-studio.v1';
function Card({data}){
 return <article><Handle type="target" position={Position.Top}/><small>{data.isEntrypoint?'СТАРТ':data.payment?'ПЕСОЧНИЦА':data.keyboard?.length?'ВЫБОР':'СООБЩЕНИЕ'}</small><p>{data.message}</p><Handle type="source" position={Position.Bottom}/></article>;
}
const nodeTypes={card:Card};
function Editor(){
 const [nodes,N]=useState(sample.nodes),[edges,E]=useState(sample.edges),[id,I]=useState(sample.nodes[0].id),[edgeId,J]=useState(null),[preview,P]=useState(false),[status,S]=useState('');
 const picker=useRef(null);
 const node=nodes.find(n=>n.id===id),edge=edges.find(e=>e.id===edgeId);
 const data=node?.data;
 function pack(){return validate({version:1,nodes:nodes.map(({id,data,position})=>({id,data,position})),edges:edges.map(({id,source,target,label})=>({id,source,target,label:label||''}))});}
 function load(value){const f=validate(value);N(f.nodes);E(f.edges);I(f.nodes[0].id);J(null);P(false);}
 async function attempt(fn,msg){try{await fn();S(msg);}catch(error){S(error.message);}}
 function change(patch){N(nodes.map(n=>n.id===id?{...n,data:{...n.data,...patch}}:n));}
 function add(){const key=crypto.randomUUID();N([...nodes,{id:key,position:{x:(node?.position.x||0)+100,y:(node?.position.y||0)+120},data:{message:'Новое сообщение'}}]);I(key);J(null);}
 function download(){const url=URL.createObjectURL(new Blob([JSON.stringify(pack(),null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='flow.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 return <><header><h1>BotFlow Studio</h1><nav>
 <button onClick={()=>load({version:1,nodes:[{id:'start',position:{x:50,y:50},data:{message:'Привет!',isEntrypoint:true}}],edges:[]})}>Новый</button>
 <button onClick={()=>attempt(()=>localStorage.setItem(storage,JSON.stringify(pack())),'Сохранено в браузере')}>Сохранить</button>
 <button onClick={()=>attempt(()=>load(JSON.parse(localStorage.getItem(storage))),'Сценарий открыт')}>Открыть</button>
 <button onClick={()=>attempt(download,'Экспорт готов')}>Экспорт</button><button onClick={()=>picker.current.click()}>Импорт</button><input hidden ref={picker} type="file" accept=".json" onChange={e=>{const file=e.target.files[0];e.target.value='';if(file)attempt(async()=>load(JSON.parse(await file.text())),'Импорт готов');}}/>
 <button className="primary" onClick={()=>attempt(()=>{pack();P(!preview)},'')}>{preview?'Закрыть тест':'Тест бота'}</button></nav></header>
 <main><section><ReactFlow nodes={nodes.map(n=>({...n,type:'card'}))} edges={edges} nodeTypes={nodeTypes} fitView onNodeClick={(_,n)=>{I(n.id);J(null)}} onEdgeClick={(_,e)=>{J(e.id);I(null)}} onNodesChange={changes=>N(ns=>applyNodeChanges(changes,ns))} onEdgesChange={changes=>E(es=>applyEdgeChanges(changes,es))} onConnect={c=>E(es=>addEdge({...c,label:''},es))}><Background/><Controls/></ReactFlow></section>
 <aside><button onClick={add}>＋ Добавить узел</button>
 {data && <><h2>Свойства узла</h2><label>Сообщение<textarea value={data.message} onChange={e=>change({message:e.target.value})}/></label>
 <label>Тип<select value={data.payment?'payment':data.keyboard?'choice':'message'} onChange={e=>change({keyboard:e.target.value==='choice'?[['Далее']]:undefined,payment:e.target.value==='payment'?{provider:'sandbox',title:'Тестовый заказ',amount:100,currency:'RUB'}:undefined})}><option value="message">Сообщение</option><option value="choice">Кнопки</option><option value="payment">Тестовый платёж</option></select></label>
 {data.keyboard && <label>Кнопки, по одной в строке<textarea value={data.keyboard.flat().join('\n')} onChange={e=>change({keyboard:e.target.value.split('\n').map(v=>[v])})}/></label>}
 {data.payment && <><label>Название заказа<input value={data.payment.title} onChange={e=>change({payment:{...data.payment,title:e.target.value}})}/></label><label>Сумма<input type="number" value={data.payment.amount} onChange={e=>change({payment:{...data.payment,amount:Number(e.target.value)}})}/></label></>}
 <label>Задержка, сек<input type="number" min="0" max="120" value={data.delay_seconds||0} onChange={e=>change({delay_seconds:Number(e.target.value)})}/></label>
 <button disabled={data.isEntrypoint} onClick={()=>N(nodes.map(n=>({...n,data:{...n.data,isEntrypoint:n.id===id}})))}>Назначить стартом</button></>}
 {edge && <><h2>Переход</h2><label>Условие<select value={edge.label||''} onChange={e=>E(edges.map(x=>x.id===edgeId?{...x,label:e.target.value}:x))}><option value="">По умолчанию</option>{(nodes.find(n=>n.id===edge.source)?.data.keyboard||[]).flat().map(b=><option key={b}>{`btn == '${b}'`}</option>)}{nodes.find(n=>n.id===edge.source)?.data.payment && ['paid','pending','failed'].map(s=><option key={s}>{`payment_status == '${s}'`}</option>)}</select></label></>}
 <p className="hint">Соедините нижнюю точку одного узла с верхней точкой другого. Нажмите на линию, чтобы выбрать условие перехода.</p><output>{status}</output></aside>
 {preview && <div className="preview"><ChatSimulator nodes={nodes} edges={edges} subtitle="Локальная песочница" onClose={()=>P(false)}/></div>}</main></>;
}
createRoot(document.getElementById('root')).render(<Editor/>);
