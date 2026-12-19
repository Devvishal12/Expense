import {jsPDF} from 'jspdf'

const date=d=>new Date(d).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'Asia/Kolkata'})
const currency=n=>(n/100).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})

export function saveInvoice({entries,issued,token}){
  const doc=new jsPDF({unit:'pt',format:'a4',compress:true})
  const ref=token.slice(0,8).toUpperCase()
  const ink='#18181b', grey='#575764', blue='#3254b4'
  function text(value,x,y,size=11,color=ink,bold=false,align='left'){
    doc.setFont('helvetica',bold?'bold':'normal').setFontSize(size).setTextColor(color)
    doc.text(value,x,y,{align})
  }
  function heading(){
    text('EXPENSE   /   FAMILY & FRIENDS',40,48,10,blue,true)
    text('INV-'+ref,555,48,11,grey,true,'right')
    text('Expense invoice',40,98,28,ink,true)
    text('Issued '+date(issued),555,98,11,grey,false,'right')
    doc.setFillColor(239,242,250).roundedRect(40,124,515,32,5,5,'F')
    text('DATE (IST)',50,144,9,grey,true)
    text('EXPENSE / BUDGET',150,144,9,grey,true)
    text('AMOUNT (INR)',545,144,9,grey,true,'right')
  }
  // Use browser shaping for Hindi, emoji and other non-Latin labels.
  function label(value,y,bold){
    const clean=value.replace(/\s+/g,' ').trim()
    if(/^[ -~]+$/.test(clean)){
      doc.setFont('helvetica',bold?'bold':'normal').setFontSize(bold?11:10)
      const lines=doc.splitTextToSize(clean,260)
      for(const line of lines){text(line,150,y,bold?11:10,bold?ink:grey,bold);y+=15}
      return y
    }
    const canvas=document.createElement('canvas')
    canvas.width=780;canvas.height=54
    const ctx=canvas.getContext('2d')
    ctx.scale(3,3)
    ctx.font=(bold?'600 11px':'10px')+' sans-serif'
    ctx.fillStyle=bold?ink:grey
    let line=''
    const draw=()=>{ctx.clearRect(0,0,260,18);ctx.fillText(line,0,13,260);doc.addImage(canvas.toDataURL(),'PNG',150,y-13,260,18);y+=18}
    for(const {segment} of new Intl.Segmenter().segment(clean)){
      if(ctx.measureText(line+segment).width>258){draw();line=''}
      line+=segment
    }
    draw()
    return y
  }
  heading()
  let y=182,total=0
  const next=()=>{doc.addPage();heading();y=182}
  for(const e of entries){
    if(y>630)next()
    const amount=Math.round(Number(e.amount)*100)
    total+=amount
    text(date(e.createdAt),50,y,10,grey)
    text(currency(amount),545,y,11,ink,true,'right')
    y=label(e.name,y,true)
    y=label(e.category,y,false)
    doc.setDrawColor(225,226,232).line(40,y,555,y)
    y+=23
  }
  if(y>708)next()
  doc.setFillColor(24,24,27).roundedRect(40,y,515,52,8,8,'F')
  text('TOTAL   /   '+entries.length+' ITEMS',55,y+31,10,'#ffffff',true)
  text('INR '+currency(total),540,y+32,17,'#ffffff',true,'right')
  const pages=doc.getNumberOfPages()
  for(let i=1;i<=pages;i++){
    doc.setPage(i)
    text('Personal expense summary only. No tax or payment due.',40,802,9,grey)
    text(i+' / '+pages,555,802,9,grey,false,'right')
  }
  doc.save('Expense-INV-'+ref+'.pdf')
}
