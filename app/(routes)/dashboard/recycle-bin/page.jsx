import {groupUndoOptions} from '@/app/actions'
import RecycleBin from './RecycleBin'

export default async function Page(){
  return <main><RecycleBin items={await groupUndoOptions()}/></main>
}
