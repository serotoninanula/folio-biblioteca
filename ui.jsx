import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
const schemas={libros:['titulo','autor','tema'],usuarios:['nombre','codigo'],prestamos:['libro','usuario']}
const labels={titulo:'Título',autor:'Autor',tema:'Tema',nombre:'Nombre',codigo:'Código',libro:'Ejemplar',usuario:'Lector'}
const nouns={libros:'libro',usuarios:'lector',prestamos:'préstamo'}
const tabs={inicio:'Inicio',libros:'Catálogo',usuarios:'Lectores',prestamos:'Préstamos'}
async function api(path,method='GET',body){
 const r=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 const data=await r.json()
 if(!r.ok)throw Error(data.error)
 return data
}
const fold=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
function App(){
 const [data,setData]=useState({libros:[],usuarios:[],prestamos:[]})
 const [tab,change]=useState('inicio'),[query,search]=useState(''),[form,edit]=useState(null),[msg,notify]=useState(''),[busy,pending]=useState(false)
 async function refresh(){let rows=await Promise.all(Object.keys(schemas).map(k=>api(k)));setData(Object.fromEntries(Object.keys(schemas).map((k,i)=>[k,rows[i]])))}
 useEffect(()=>{refresh().catch(e=>notify(e.message))},[])
 const {libros,usuarios,prestamos}=data
 const loans=prestamos.filter(p=>!p.fin)
 const find=(rows,id)=>rows.find(r=>r.id===id)
 const available=id=>!loans.some(p=>p.libro===id)
 const home=tab==='inicio',kind=home?'libros':tab
 const rows=(data[kind]||[]).filter(r=>fold(Object.values(r).join(' ')+(kind==='prestamos'?find(libros,r.libro)?.titulo+find(usuarios,r.usuario)?.nombre:'')).includes(fold(query)))
 function go(k){change(k);edit(null);notify('');search('')}
 async function mutate(path,method,body){
  pending(true)
  try{await api(path,method,body);edit(null);search('');await refresh();notify('Cambios guardados')}
  catch(e){notify(e.message)}finally{pending(false)}
 }
 function save(e){
  e.preventDefault()
  const body=Object.fromEntries(new FormData(e.target))
  if(Object.values(body).some(v=>!v.trim()))return notify('Completa todos los campos')
  if(kind==='prestamos'){body.libro=Number(body.libro);body.usuario=Number(body.usuario)}
  mutate(kind+(form.id?'/'+form.id:''),form.id?'PUT':'POST',body)
 }
 function open(k,o){go(k);edit(o)}
 function actions(r){return <div className="actions"><button disabled={busy} onClick={()=>open(kind,r)}>Editar</button><button disabled={busy} className="danger" onClick={()=>confirm('¿Eliminar este registro?')&&mutate(kind+'/'+r.id,'DELETE')}>Eliminar</button></div>}
 return <><header><nav><strong>◧ Folio</strong>{Object.entries(tabs).map(([k,v])=><button key={k} aria-pressed={tab===k} onClick={()=>go(k)}>{v}</button>)}</nav></header>
 <main><div className="intro"><div><small>BIBLIOTECA  /  CIRCULACIÓN</small><h1>{form?(form.id?'Editar ':'Nuevo ')+nouns[kind]:home?'Mesa de lectura':tabs[kind]}</h1></div>
 {!form&&<button className="primary" onClick={()=>open(home?'prestamos':kind,{})}>+ Nuevo {home?'préstamo':nouns[kind]}</button>}</div>
 {msg&&<p role="status">{msg}</p>}
 {form?<form onSubmit={save}>{schemas[kind].map(k=><label key={k}>{labels[k]}{kind==='prestamos'?<select name={k} required defaultValue={form[k]||''}><option value="">Selecciona...</option>{(k==='libro'?libros.filter(l=>available(l.id)||l.id===form.libro):usuarios).map(r=><option key={r.id} value={r.id}>{r.titulo||r.nombre} · {r.codigo||r.autor}</option>)}</select>:<input name={k} required maxLength="100" defaultValue={form[k]||''}/>}</label>)}<button className="primary" disabled={busy}>Guardar</button> <button type="button" onClick={()=>go(kind)}>Cancelar</button></form>:<>
 {home&&<section className="stats">{[[libros.length,'Ejemplares'],[libros.length-loans.length,'Disponibles'],[loans.length,'En préstamo'],[usuarios.length,'Lectores']].map(([v,k])=><article key={k}><b>{v}</b>{k}</article>)}</section>}
 <div className="toolbar"><h2>{home?'Colección':rows.length+' registros'}</h2><input aria-label="Buscar" placeholder="Buscar en la colección…" value={query} onChange={e=>search(e.target.value)}/></div>
 {!rows.length&&<p>Sin resultados. Prueba otra búsqueda o añade un registro.</p>}
 <section className="grid">{rows.map(r=><article key={r.id}>{kind==='libros'?<>
 <div className={'cover c'+(r.id%4)}><small>{r.tema}</small><h2>{r.titulo}</h2><span>{r.autor}</span></div>
 <div className="line"><span className={available(r.id)?'ok':'out'}>{available(r.id)?'Disponible':'Prestado'}</span>
 {available(r.id)&&<button onClick={()=>open('prestamos',{libro:r.id})}>Prestar ↗</button>}</div>{!home&&actions(r)}</>:kind==='usuarios'?<><small>{r.codigo}</small><h2>{r.nombre}</h2><p>{loans.filter(p=>p.usuario===r.id).length} préstamos activos</p>{actions(r)}</>:<>
 <small>{r.fin?'DEVUELTO':'ACTIVO'} · {r.inicio.slice(0,10)}</small><h2>{find(libros,r.libro)?.titulo}</h2><p>{find(usuarios,r.usuario)?.nombre}</p>
 {r.fin?<span className="ok">Devuelto el {r.fin.slice(0,10)}</span>:<><button disabled={busy} className="primary" onClick={()=>mutate('prestamos/'+r.id+'/devolver','PATCH')}>Devolver</button>{actions(r)}</>}</>}</article>)}</section></>}</main></>
}
createRoot(document.getElementById('root')).render(<App/>)
