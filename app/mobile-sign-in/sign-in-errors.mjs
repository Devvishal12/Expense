export function mobileSignInError(error, step){
 const failure=error?.errors?.[0]
 const code=failure?.code
 if(error?.status===429||code==='too_many_requests'||code==='too_many_attempts')
  return 'Too many attempts. Wait a few minutes before trying again.'
 if(code==='form_identifier_not_found'||code==='strategy_for_user_invalid'||code==='strategy_not_enabled')
  return 'Phone OTP requires a verified number on your Expense account and SMS sign-in enabled in Clerk. You can use Google to sign in.'
 if(code==='form_code_incorrect')
  return 'That SMS code is incorrect. Check it and try again.'
 if(code==='verification_expired')
  return 'That SMS code has expired. Request a new code.'
 if(typeof code==='string'&&code.includes('captcha'))
  return 'Complete the browser verification, then try again.'
 if(code==='form_param_value_invalid'){
  const param=failure.meta?.paramName
  const detail=(failure.longMessage??failure.message??'')
   .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi,'[email]')
   .replace(/\+?\d[\d ().-]{5,}\d/g,'[number]').trim().slice(0,240)
  const hint=param==='strategy'
   ? 'Clerk rejected the SMS sign-in method. Check that SMS verification code is enabled for sign-in on the Clerk instance used by Expense.'
   : ['identifier','phone_number'].includes(param)
    ? 'Clerk rejected the phone sign-in identifier. Check the country code and use the verified number on your Expense account.'
    : 'Clerk rejected a value in the sign-in request.'
  const field=typeof param==='string'&&/^[a-z_]{1,32}$/.test(param)?` · field: ${param}`:''
  return `${hint}${detail?' '+detail:''} (Clerk: ${code}${field})`
 }
 const reference=typeof code==='string'&&/^[a-z0-9_]{1,64}$/.test(code)?` (Clerk: ${code})`:''
 const message=step==='google'?'Could not open Google sign-in.':step==='verify'?'Could not verify the SMS code.':'Clerk could not send an SMS code.'
 return message+reference
}
