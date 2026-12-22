import styles from './phone-auth.module.css'

export default function PhoneAuthShell({title,children}){
 return <main className={styles.screen}>
  <section className={styles.card}>
   <header className={styles.header}>
    <img src="/paisa.svg" width="52" height="52" alt=""/>
    <span>Expense</span>
   </header>
   <h1>{title}</h1>
   {children}
  </section>
 </main>
}
