import PublicFrame, {Example} from '@/app/_components/PublicFrame'
import QrSignIn from './QrSignIn'

export default function Page() {
  return <PublicFrame>
    <main className="signInGrid">
      <section className="signInProof">
        <h1>Shared bills that split themselves.</h1>
        <p className="signInIntro">Scan once with Expense on your phone to open your personal and group ledgers here.</p>
        <Example/>
      </section>
      <QrSignIn />
    </main>
  </PublicFrame>
}
