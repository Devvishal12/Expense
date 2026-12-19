import Groups from '../page'
export default async function Detail({params}){
 return <Groups searchParams={{g:(await params).id}}/>
}
