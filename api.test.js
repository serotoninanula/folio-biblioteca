import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import {createApp} from './server.js'
const book={titulo:'El túnel',autor:'Ernesto Sabato',tema:'Novela'}
const person={nombre:'Sara',codigo:'U24'}
function caso(name,fn){test(name,async t=>{
 const app=createApp()
 t.after(()=>app.locals.db.close())
 await fn(request(app),app.locals.db)
})}
caso('Libro · crear, consultar, editar y eliminar',async a=>{
 await a.post('/api/libros').send(book).expect(201)
 await a.get('/api/libros/1').expect(200,{id:1,...book})
 await a.put('/api/libros/1').send({...book,tema:'Ficción'}).expect(200)
 assert.equal((await a.get('/api/libros')).body[0].tema,'Ficción')
 await a.delete('/api/libros/1').expect(200)
 await a.get('/api/libros/1').expect(404)
})
caso('Lector · CRUD y código único',async a=>{
 await a.post('/api/usuarios').send(person).expect(201)
 await a.post('/api/usuarios').send({...person,codigo:'u24'}).expect(409)
 await a.put('/api/usuarios/1').send({...person,nombre:'Lina'}).expect(200)
 assert.equal((await a.get('/api/usuarios/1')).body.nombre,'Lina')
 await a.delete('/api/usuarios/1').expect(200)
})
caso('Campos vacíos y formato de ID → 400',async a=>{
 await a.post('/api/libros').send({...book,autor:'  '}).expect(400)
 await a.get('/api/usuarios/abc').expect(400)
})
caso('Referencia inválida → 409',a=>a.post('/api/prestamos').send({libro:2,usuario:1}).expect(409))
caso('Préstamo exclusivo, devolución y nueva salida',async a=>{
 await a.post('/api/usuarios').send(person).expect(201)
 await a.post('/api/libros').send(book).expect(201)
 const loan=()=>a.post('/api/prestamos').send({libro:1,usuario:1})
 await loan().expect(201)
 await loan().expect(409)
 await a.delete('/api/libros/1').expect(409)
 await a.patch('/api/prestamos/1/devolver').expect(200)
 await a.patch('/api/prestamos/1/devolver').expect(409)
 await loan().expect(201)
 assert.equal((await a.get('/api/prestamos')).body.length,2)
})
caso('Registro inexistente → 404',a=>a.delete('/api/usuarios/42').expect(404))
caso('Error de almacenamiento → 500 sin filtrar detalles',async(a,db)=>{
 db.exec('DROP TABLE prestamos')
 await a.get('/api/prestamos').expect(500,{error:'Error interno'})
})
