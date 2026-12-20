'use client';
export default function ErrorPage({reset}:{reset:()=>void}){
 return <main className="auth"><section className="auth-card" role="alert">
  <h1>We couldn’t open this page</h1>
  <p>Your saved work is still linked to your account.</p>
  <button className="primary" onClick={reset}>Try again</button>{' '}
  <a href="/">Return home</a>
 </section></main>
}
