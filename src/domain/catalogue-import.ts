import type { CatalogueProduct } from './catalogue'
/** RFC-style quoted cells, including embedded delimiters and newlines. No formulas are evaluated. */
export function parseCatalogueCsv(text: string): Omit<CatalogueProduct,'image'|'active'|'used'>[] {
 const separator = text.split(/\r?\n/)[0].includes(';') ? ';' : ','
 const rows: string[][] = [], row: string[] = []; let cell='',quoted=false
 text=text.replace(/^\uFEFF/,'')
 for(let i=0;i<text.length;i++) {const char=text[i];if(char==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++}else quoted=!quoted}else if(char===separator&&!quoted){row.push(cell);cell=''}else if(char==='\n'&&!quoted){row.push(cell.replace(/\r$/,''));if(row.some(v=>v.trim()))rows.push([...row]);row.length=0;cell=''}else cell+=char}
 if(quoted)throw new Error('Guillemets non fermés dans le CSV.')
 row.push(cell.replace(/\r$/,''));if(row.some(v=>v.trim()))rows.push(row)
 const headers=rows.shift()?.map(h=>h.trim().toLowerCase())||[],required=['nom','marque','categorie','puissance','detail','prix']
 if(required.some(h=>!headers.includes(h)))throw new Error('Colonnes requises : nom, marque, categorie, puissance, detail, prix (en USD).')
 if(!rows.length||rows.length>1000)throw new Error('Le CSV doit contenir de 1 à 1 000 produits.')
 const names=new Set<string>()
 return rows.map((values,index)=>{
  const get=(name:string)=>(values[headers.indexOf(name)]||'').trim(),name=get('nom'),category=get('categorie') as CatalogueProduct['category'],price=Number(get('prix').replace(',','.'))
  if(!name||names.has(name.toLocaleLowerCase('fr'))||!['Panneaux solaires','Batteries','Onduleurs','Accessoires'].includes(category)||!Number.isFinite(price)||price<0||get('prix')==='')throw new Error(`Ligne ${index+2} : vérifiez le nom unique, la catégorie et le prix positif.`)
  names.add(name.toLocaleLowerCase('fr'))
  return {name,brand:get('marque'),category,power:get('puissance'),detail:get('detail'),price:price.toLocaleString('en-US',{useGrouping:false})+' $'}
 })
}
