import MobileSignIn from './MobileSignIn'
export default async function Page({searchParams}){
 const {method}=await searchParams
 return <MobileSignIn initialMethod={method==='phone'?'phone':'google'}/>
}
