import {expenses,destinations} from '@/app/actions'
import History from './History'

export default async function Transactions({searchParams}){
  const [{from,to},rows,groups]=await Promise.all([searchParams,expenses(),destinations()])
  const date=value=>typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value)?value:''
  return <History key={date(from)+date(to)} rows={rows} groups={groups} from={date(from)} to={date(to)}/>
}
