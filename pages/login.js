import { useRouter } from "next/router";
import styles from "@/styles/dashboard.module.css";

export default function Login() {
  const router = useRouter();
  const hasError = router.query.error === "1";

  return (
    <div className={styles.loginPage}>
      <form method="POST" action="/api/auth/login" className={styles.loginCard}>
        <div className={styles.loginLogo}>Solar X</div>
        <div className={styles.loginSubtitle}>Ops Dashboard</div>
        <label className={styles.loginLabel} htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoFocus
          required
          className={styles.loginInput}
          placeholder="Enter password"
        />
        <button type="submit" className={styles.loginBtn}>Sign in</button>
        {hasError && <div className={styles.loginError}>Incorrect password. Try again.</div>}
      </form>
    </div>
  );
}
