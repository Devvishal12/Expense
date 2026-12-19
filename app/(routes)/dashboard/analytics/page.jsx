import {expenses} from '@/app/actions'
import Report from './Report'

export default async function Analytics(){
  const rows=await expenses()
  return <Report rows={rows.map(({amount,category,createdAt})=>({amount,category,createdAt}))}/>
}
