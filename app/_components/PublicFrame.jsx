import Image from 'next/image'
import Link from 'next/link'
import SplitBar from '@/components/SplitBar'
import './public-frame.css'

const split = [
  {member:'Rohan', owes:281, paid:842},
  {member:'Ananya', owes:281},
  {member:'You', owes:280},
]

export function Example() {
  return <article className="signInReceipt" aria-label="Example split receipt">
    <header>
      <h2>Dinner at Empire · ₹842</h2>
      <p>Paid by Rohan · Split 3 ways</p>
    </header>
    <SplitBar shares={split}/>
    <dl>{split.map(({member, owes, paid}) =>
      <div key={member} className="signInReceiptRow">
        <dt>{member}</dt>
        <dd><span>{paid ? 'Paid' : 'Owes'}</span> <strong>₹{paid || owes}</strong></dd>
      </div>)}</dl>
  </article>
}

export default function PublicFrame({children}) {
  return <div className="expenseSignIn min-h-dvh">
    <header className="signInTopbar">
      <div className="signInTopbarInner">
        <Link href="/" className="signInBrand">
          <Image src="/paisa.svg" width={28} height={28} alt="" />
          <span><strong>Expense</strong> · Family &amp; friends</span>
        </Link>
        <Link href="/about" className="signInAbout">About Expense</Link>
      </div>
    </header>
    {children}
  </div>
}
