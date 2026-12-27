import Image from 'next/image'
import Link from 'next/link'

export default function Hero({signedIn}) {
  return (
    <div className="signInGrid">
      <section className="signInProof">
        <h1>Track spending. Split bills.</h1>
        <p className="signInIntro">Compare this week’s spending with last week’s. Split a dinner bill with friends and see who still owes you.</p>
        <div className="heroAction">
          <Link className="publicAction" href={signedIn ? '/dashboard/groups' : '/sign-in'}>
            {signedIn ? 'Open groups' : 'Sign in with your phone'}
          </Link>
        </div>
      </section>
      <Image className="productShot" src="/expense-week.png" width={1020} height={830}
        priority unoptimized alt="Expense weekly dashboard with sample spending of ₹4,740, down 10% from ₹5,280 the week before."/>
    </div>
  )
}
