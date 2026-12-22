import {AuthenticateWithRedirectCallback} from '@clerk/nextjs'
export default function Callback(){
 return <AuthenticateWithRedirectCallback signInForceRedirectUrl="/dashboard/connect" signUpForceRedirectUrl="/dashboard/connect"/>
}
