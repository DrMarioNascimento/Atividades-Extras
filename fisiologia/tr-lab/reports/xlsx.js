// OOXML local. As células de texto são sempre strings literais, inclusive nomes
// que começam com =, +, - ou @. Nenhum dado do relatório sai do navegador.
const utf8 = new TextEncoder()
const esc = x => String(x).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const rns = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const pkg = 'http://schemas.openxmlformats.org/package/2006/relationships'
const styles = xml + `<styleSheet xmlns="${ns}">
  <fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>
  <fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF125465"/><bgColor indexed="64"/></patternFill></fill></fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
  <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1"/>
  <xf numFmtId="10" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
  <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="center"/></xf></cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`
const col = n => (n >= 26 ? col(Math.floor(n / 26) - 1) : '') + String.fromCharCode(65 + n % 26)
function sheet({header, rows, widths = [], filter = true}) {
  const width = (h,i)=>widths[i]||(['Início','Fim','Registrado em'].includes(h)?30:h.startsWith('ID ')?40:Math.max(15,h.length+5))
  const cols = header.map((h, i) => `<col min="${i+1}" max="${i+1}" width="${width(h,i)}" customWidth="1"/>`).join('')
  const refs = header.map((h,i)=>col(i))
  const chunks = []
  let data = xml + `<worksheet xmlns="${ns}"><sheetViews><sheetView workbookViewId="0"><pane xSplit="1" ySplit="1" topLeftCell="B2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols>${cols}</cols><sheetData>`
  let n = 0
  function add(row) {
    data += `<row r="${++n}"${n===1?' ht="24" customHeight="1"':''}>`
    row.forEach((v,i)=>{
      if (v == null || (typeof v==='number' && !Number.isFinite(v))) return
      const ref = refs[i] + n
      if (Number.isFinite(v)) data += `<c r="${ref}"${header[i].endsWith('(%)')?' s="2"':''}><v>${v}</v></c>`
      else data += `<c r="${ref}" t="inlineStr"${n===1?' s="1"':String(v).length>width(header[i],i)-2?' s="3"':''}><is><t xml:space="preserve">${esc(v)}</t></is></c>`
    })
    data += '</row>'
    if (data.length > 131072) { chunks.push(utf8.encode(data)); data='' }
  }
  add(header)
  for (const r of rows) add(r)
  data += '</sheetData>' + (filter && n>1 ? `<autoFilter ref="A1:${refs.at(-1)}${n}"/>` : '') + '</worksheet>'
  chunks.push(utf8.encode(data))
  return chunks
}

// ZIP32 com CRC por membro, usando compressão nativa quando disponível.
const crcTable = Uint32Array.from({length:256}, (_,i)=>{
  for(let k=0;k<8;k++) i = (i & 1) ? (i >>> 1) ^ 0xedb88320 : i >>> 1
  return i
})
function header(...values) {
  const a = new Uint8Array(values.reduce((n,v)=>n+(Array.isArray(v)?4:2),0))
  const dv = new DataView(a.buffer)
  let i = 0
  for (const v of values) {
    if (Array.isArray(v)) {dv.setUint32(i,v[0],true);i+=4}
    else {dv.setUint16(i,v,true);i+=2}
  }
  return a
}
export async function workbook(sheets) {
  const files=[], central=[]
  let offset=0, length=0
  async function add(path, data) {
    const chunks = typeof data==='string' ? [utf8.encode(data)] : data
    let crc=-1, size=0
    for(const block of chunks) {
      size+=block.length
      for (let i=0;i<block.length;i++) crc=(crc>>>8)^crcTable[(crc^block[i]) & 255]
    }
    const src=new Blob(chunks)
    let body=src
    try { body=await new Response(src.stream().pipeThrough(new CompressionStream('deflate-raw'))).blob() }
    catch { /* Safari sem DEFLATE bruto aceita ZIP sem compressão. */ }
    const name = utf8.encode(path)
    const common = [20,0,body===src?0:8,0,33,[~crc],[body.size],[size],name.length,0]
    const local=header([0x04034b50],...common)
    const cd=header([0x02014b50],20,...common,0,0,0,[0],[offset])
    files.push(local,name,body)
    central.push(cd,name)
    offset+=local.length+name.length+body.size
    length+=cd.length+name.length
  }
  const tags = fn => sheets.map((s,i)=>fn(s,i+1)).join('')
  await add('[Content_Types].xml',xml+`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${tags((s,n)=>`<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)}</Types>`)
  await add('_rels/.rels',xml+`<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${rns}/officeDocument" Target="xl/workbook.xml"/></Relationships>`)
  await add('xl/workbook.xml',xml+`<workbook xmlns="${ns}" xmlns:r="${rns}"><sheets>${tags((s,n)=>`<sheet name="${esc(s.name)}" sheetId="${n}" r:id="rId${n}"/>`)}</sheets></workbook>`)
  await add('xl/_rels/workbook.xml.rels',xml+`<Relationships xmlns="${pkg}">${tags((s,n)=>`<Relationship Id="rId${n}" Type="${rns}/worksheet" Target="worksheets/sheet${n}.xml"/>`)}<Relationship Id="styles" Type="${rns}/styles" Target="styles.xml"/></Relationships>`)
  await add('xl/styles.xml',styles)
  for (const [i,s] of sheets.entries()) await add('xl/worksheets/sheet'+(i+1)+'.xml',sheet(s))
  const n=central.length/2
  return new Blob([...files,...central,header([0x06054b50],0,0,n,n,[length],[offset],0)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
