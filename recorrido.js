import {chromium,expect} from '@playwright/test'
import {mkdirSync} from 'node:fs'
import {createApp} from './server.js'
import {once} from 'node:events'
mkdirSync('evidencias',{recursive:true})
const server=createApp(':memory:',true).listen(0,'127.0.0.1')
await once(server,'listening')
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME||undefined})
 const page=await browser.newPage({viewport:{width:1366,height:920}})
 page.setDefaultTimeout(5000)
 const click=name=>page.getByRole('button',{name,exact:true}).click()
 const shot=async id=>{
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy()
  await page.screenshot({path:'evidencias/'+id+'.png',fullPage:true})
  console.log('OK',id)
 }
 await page.goto('http://127.0.0.1:'+server.address().port)
 await expect(page.getByText('Cosmos')).toBeVisible()
 await shot('01-inicio')
 await click('Catálogo')
 await shot('02-catalogo')
 await click('+ Nuevo libro')
 for(const [field,val] of [['Título','Pedro Páramo'],['Autor','Juan Rulfo'],['Tema','Literatura']])await page.getByLabel(field).fill(val)
 await shot('03-formulario')
 await click('Guardar')
 await expect(page.getByText('Pedro Páramo')).toBeVisible()
 await page.reload()
 await page.getByLabel('Buscar').fill('paramo')
 await expect(page.getByText('Pedro Páramo')).toBeVisible()
 await click('Prestar ↗')
 await page.getByLabel('Lector').selectOption({label:'Luis Sol · DEMO-02'})
 await click('Guardar')
 await expect(page.getByText('Luis Sol')).toBeVisible()
 await shot('04-prestamos')
 await page.getByRole('article').filter({hasText:'Pedro Páramo'}).getByText('Devolver').click()
 await expect(page.getByText(/Devuelto el/)).toBeVisible()
 await click('Lectores')
 await shot('05-lectores')
 await page.setViewportSize({width:390,height:844})
 await click('Inicio')
 await page.getByLabel('Buscar').fill('paramo')
 await expect(page.getByText('Disponible',{exact:true})).toBeVisible()
 await shot('06-movil')
 await click('Préstamos')
 await shot('07-devolucion')
}finally{await browser?.close();server.close()}
