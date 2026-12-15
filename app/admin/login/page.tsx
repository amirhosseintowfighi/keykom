import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/auth/admin";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "ورود به پنل مدیریت", robots: { index: false, follow: false } };

export default async function AdminLogin() {
  if (await currentAdmin()) redirect("/admin");
  return (
    <main className="login-wrap">
      <div className="panel">
        <div style={{ textAlign: "center", marginBottom: "1rem" }}>
          <span className="logo-mark" style={{ width: 80, color: "var(--ink)" }} aria-hidden="true" />
          <h1 style={{ fontSize: "1.3rem", marginTop: ".5rem" }}>پنل مدیریت کیکم</h1>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
