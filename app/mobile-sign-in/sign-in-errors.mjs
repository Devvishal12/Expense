export function mobileSignInError(error, step){
 const code=error?.errors?.[0]?.code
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
 const reference=typeof code==='string'&&/^[a-z0-9_]{1,64}$/.test(code)?` (Clerk: ${code})`:''
 const message=step==='google'?'Could not open Google sign-in.':step==='verify'?'Could not verify the SMS code.':'Clerk could not send an SMS code.'
 return message+reference
}
