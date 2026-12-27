import { Link, useLocation } from "react-router";
import { FormField } from "@/components/form-field";
import * as api from "@/lib/api";
import { AuthForm, authLink } from "./auth-form";

export function SignupPage() {
  const { state } = useLocation(); // the page to return to
  return (
    <AuthForm
      title="Create your library"
      action="Create account"
      submit={(form) =>
        api.signUp(String(form.get("name")), String(form.get("email")), String(form.get("password")))
      }
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" state={state} className={authLink}>
            Log in
          </Link>
        </>
      }
    >
      <FormField label="Name" name="name" autoComplete="name" maxLength={80} />
      <FormField label="Email" name="email" type="email" autoComplete="email" />
      <FormField
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        maxLength={128}
        hint="At least 8 characters."
      />
    </AuthForm>
  );
}
