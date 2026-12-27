import PublicFrame, {Example} from '@/app/_components/PublicFrame'
import QrSignIn from './QrSignIn'

export default function Page() {
  return <PublicFrame>
    <main className="signInGrid">
      <section className="signInProof">
        <h1>Open your ledgers on this browser.</h1>
        <p className="signInIntro">Approve the QR code in the Android app to see your budgets, group bills and balances.</p>
        <Example/>
      </section>
      <QrSignIn />
    </main>
  </PublicFrame>
}
