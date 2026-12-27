import { Link, useLocation } from "react-router";
import { FormField } from "@/components/form-field";
import * as api from "@/lib/api";
import { AuthForm, authLink } from "./auth-form";

export function LoginPage() {
  const { state } = useLocation(); // the page to return to
  return (
    <AuthForm
      title="Welcome back"
      action="Log in"
      submit={(form) => api.logIn(String(form.get("email")), String(form.get("password")))}
      footer={
        <>
          New here?{" "}
          <Link to="/signup" state={state} className={authLink}>
            Create an account
          </Link>
        </>
      }
    >
      <FormField label="Email" name="email" type="email" autoComplete="email" />
      <FormField label="Password" name="password" type="password" autoComplete="current-password" />
    </AuthForm>
  );
}
