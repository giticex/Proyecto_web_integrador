import { useEffect, useState } from 'react';
import { Download, RefreshCw, Search } from 'lucide-react';
import { formatoMoneda } from '../../utils/format';
export const money = formatoMoneda;
export const number = v => Number(v || 0);
export const sum = (rows, field='total') => rows.reduce((s,r)=>s+number(r[field]),0);
export const dateTime = v => v ? new Date(v).toLocaleString('es-PE') : '—';
export const dateKey = v => { if(!v) return ''; const d=new Date(v); return Number.isNaN(+d)?'':`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
export const ordered = (rows, field='fechaEmision') => [...rows].sort((a,b)=>new Date(b[field])-new Date(a[field]));
export const group = (rows, key, value='total') => Object.entries(rows.reduce((a,r)=>{const k=String(r[key]||'Sin especificar'); a[k]=(a[k]||0)+number(r[value]);return a;},Object.create(null))).sort((a,b)=>b[1]-a[1]);
export function useLoad(loader) {
 const [data,setData]=useState(null), [error,setError]=useState(''), [loading,setLoading]=useState(true);
 async function refresh(){setLoading(true);setError('');try{setData(await loader());}catch(e){setError(e.message||'No se pudo cargar la información.');}finally{setLoading(false);}}
 useEffect(()=>{refresh();},[]); return {data,error,loading,refresh};
}
export function useFilters(rows, field='fechaEmision', text=r=>JSON.stringify(r), initialType='') {
 const [q,setQ]=useState(''),[from,setFrom]=useState(''),[to,setTo]=useState(''),[type,setType]=useState(initialType);
 const invalid=Boolean(from&&to&&from>to);
 const filter=(predicate=()=>true)=>invalid?[]:rows.filter(r=>{const d=dateKey(r[field]);return String(text(r)).toLowerCase().includes(q.trim().toLowerCase())&&(!from||(d&&d>=from))&&(!to||(d&&d<=to))&&predicate(r,type);});
 return {q,setQ,from,setFrom,to,setTo,type,setType,invalid,filter,reset:()=>{setQ('');setFrom('');setTo('');setType(initialType);}};
}
export function exportCsv(name,columns,rows){
 const cell=v=>{let s=String(v??'');if(/^[\s]*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
 const content='\ufeff'+[columns.map(c=>cell(c.label)).join(';'),...rows.map(r=>columns.map(c=>cell(c.value(r))).join(';'))].join('\r\n');
 const url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function Header({tag='ADMINISTRACIÓN',title,description,refresh,children}) {return <header className="adHeader"><div><div className="adKicker">{tag}</div><h2>{title}</h2><p>{description}</p></div><div className="adActions">{children}{refresh&&<button className="adButton" onClick={refresh}><RefreshCw size={16}/> Actualizar</button>}</div></header>}
export function Stats({items}){return <div className="adStats">{items.map(([label,value,note])=><article className="adStat" key={label}><span>{label}</span><strong>{value}</strong>{note&&<small>{note}</small>}</article>)}</div>}
export function Panel({title,description,children,action}){return <article className="adPanel"><div className="adPanelHead"><div><h3>{title}</h3>{description&&<p>{description}</p>}</div>{action}</div>{children}</article>}
export function Status({loading,error,children}){if(loading)return <div className="adEmpty" role="status">Cargando información…</div>;if(error)return <div className="adError" role="alert">{error}</div>;return children;}
export function Filters({f,placeholder='Buscar registros…',options,optionLabel='Tipo',dates=true}){return <div className="adFilter no-print"><label className="adSearch"><span>Buscar</span><div><Search size={16}/><input value={f.q} onChange={e=>f.setQ(e.target.value)} placeholder={placeholder}/></div></label>{dates&&<><label>Desde<input type="date" value={f.from} onChange={e=>f.setFrom(e.target.value)}/></label><label>Hasta<input type="date" value={f.to} onChange={e=>f.setTo(e.target.value)}/></label></>}{options&&<label>{optionLabel}<select value={f.type} onChange={e=>f.setType(e.target.value)}><option value="">Todos</option>{options.map(x=><option key={x}>{x}</option>)}</select></label>}<button className="adButton" onClick={f.reset}>Limpiar filtros</button>{f.invalid&&<span className="adError">La fecha inicial debe ser anterior o igual a la final.</span>}</div>}
export function Table({columns,rows,id=(r,i)=>i,empty='No hay registros que coincidan.',file,limit=15}){const [page,setPage]=useState(0);const last=Math.max(0,Math.ceil(rows.length/limit)-1),p=Math.min(page,last);return <><div className="adTableTools no-print"><span>{rows.length} registro(s)</span>{file&&<button className="adButton" disabled={!rows.length} onClick={()=>exportCsv(file,columns.filter(c=>c.value),rows)}><Download size={15}/> Exportar CSV</button>}</div>{!rows.length?<div className="adEmpty">{empty}</div>:<><div className="adTableWrap"><table className="adTable"><thead><tr>{columns.map(c=><th key={c.label}>{c.label}</th>)}</tr></thead><tbody>{rows.slice(p*limit,(p+1)*limit).map((r,i)=><tr key={id(r,i)}>{columns.map(c=><td key={c.label}>{c.render?c.render(r):c.value(r)??'—'}</td>)}</tr>)}</tbody></table></div>{last>0&&<div className="adPager no-print"><button className="adButton" disabled={p===0} onClick={()=>setPage(p-1)}>Anterior</button><span>Página {p+1} de {last+1}</span><button className="adButton" disabled={p===last} onClick={()=>setPage(p+1)}>Siguiente</button></div>}</>}</>}
export function Bars({items,format=money,empty='Sin registros en el período.'}){const max=Math.max(1,...items.map(x=>Math.abs(x[1])));return items.length?<div className="adBars">{items.map(([label,value])=><div key={label}><div><span>{label}</span><strong>{format(value)}</strong></div><div className="adTrack"><span style={{width:`${Math.abs(value)/max*100}%`}}/></div></div>)}</div>:<div className="adEmpty">{empty}</div>}
export const col=(label,value,render)=>({label,value,render});
