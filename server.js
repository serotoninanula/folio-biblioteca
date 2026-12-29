import express from 'express'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export function createApp(file=':memory:',seed=false){
 const db=new DatabaseSync(file)
 db.exec(readFileSync(new URL('schema.sql',import.meta.url),'utf8'))
 if(seed && !db.prepare('PRAGMA user_version').get().user_version){
  const rows=[['El Aleph','Jorge Luis Borges','Literatura'],['Clean Code','Robert C. Martin','Software'],['La vorágine','José Eustasio Rivera','Literatura'],['Design Patterns','Erich Gamma y otros','Software'],['Cosmos','Carl Sagan','Ciencia'],['Una breve historia del tiempo','Stephen Hawking','Ciencia']]
  db.exec('BEGIN')
  for(const r of rows) db.prepare('INSERT INTO libros(titulo,autor,tema) VALUES(?,?,?)').run(...r)
  db.exec("INSERT INTO usuarios(nombre,codigo) VALUES('Ana Ríos','DEMO-01'),('Luis Sol','DEMO-02'); INSERT INTO prestamos(libro,usuario) VALUES(2,1); PRAGMA user_version=1; COMMIT")
 }
 const app=express()
 app.locals.db=db
 app.use(express.json({limit:'12kb'}),express.static('public'))
 const fail=(res,status,error)=>res.status(status).json({error})
 app.param("id",(req,res,next,id)=>/^[1-9][0-9]*$/.test(id)?next():fail(res,400,"Identificador inválido"))
 for(const [resource,fields] of Object.entries({libros:['titulo','autor','tema'],usuarios:['nombre','codigo'],prestamos:['libro','usuario']})){
  const base='/api/'+resource
  const item=base+'/:id'
  const one=id=>db.prepare('SELECT * FROM '+resource+' WHERE id=?').get(id)
  app.get(base,(_,res)=>res.json(db.prepare('SELECT * FROM '+resource+' ORDER BY id DESC').all()))
  app.get(item,(req,res)=>res.json(one(req.params.id) || (res.status(404),{error:'No existe'})))
  function save(req,res){
   const id=req.params.id
   if(id&&!one(id))return fail(res,404,'No existe')
   const values=fields.map(k=>req.body?.[k])
   if(resource==='prestamos'){
    if(values.some(v=>!Number.isSafeInteger(v)||v<1))return fail(res,400,'Elige libro y lector')
    if(id&&one(id).fin)return fail(res,409,'Préstamo ya cerrado')
   }else{
    if(values.some(v=>typeof v!=='string'||!v.trim()||v.length>100))return fail(res,400,'Completa los campos (máximo 100 caracteres)')
    values.forEach((v,i)=>values[i]=v.trim())
    if(resource==='usuarios')values[1]=values[1].toUpperCase()
   }
   const sql=id?'UPDATE '+resource+' SET '+fields.map(k=>k+'=?').join(',')+' WHERE id=?':
    'INSERT INTO '+resource+'('+fields.join(',')+') VALUES('+fields.map(()=>'?').join(',')+')'
   const result=db.prepare(sql).run(...values,...(id?[id]:[]))
   res.status(id?200:201).json(one(id||result.lastInsertRowid))
  }
  app.post(base,save)
  app.put(item,save)
  app.delete(item,(req,res)=>db.prepare('DELETE FROM '+resource+' WHERE id=?').run(req.params.id).changes?
   res.json({eliminado:true}):fail(res,404,'No existe'))
 }
 app.patch('/api/prestamos/:id/devolver',(req,res)=>{
  const id=req.params.id
  if(!db.prepare('SELECT id FROM prestamos WHERE id=?').get(id))return fail(res,404,'No existe')
  if(!db.prepare('UPDATE prestamos SET fin=CURRENT_TIMESTAMP WHERE id=? AND fin IS NULL').run(id).changes)return fail(res,409,'Ya devuelto')
  res.json({devuelto:true})
 })
 app.use((req,res)=>fail(res,404,'Ruta inexistente'))
 app.use((err,req,res,next)=>{
  if(err.status===400||err.status===413)return fail(res,err.status,'Solicitud inválida')
  if(err.errcode===787)return fail(res,409,'Referencia inexistente o con historial de préstamos')
  if(err.errcode===2067)return fail(res,409,'Registro duplicado o libro ocupado')
  console.error(err.message)
  fail(res,500,'Error interno')
 })
 return app
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const port=Number(process.env.PORT||3066)
 createApp('folio.sqlite',true).listen(port,'127.0.0.1',()=>console.log('Folio · http://127.0.0.1:'+port))
}
