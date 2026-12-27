import { useSearchParams } from "react-router";
import { FormField } from "@/components/form-field";
import { Page } from "@/components/page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/features/auth/auth-context";
import * as api from "@/lib/api";
import { DeleteAccount } from "./delete-account";
import { GoogleConnection } from "./google-connection";
import { SaveForm } from "./save-form";
import { Section } from "./section";
import { Usage } from "./usage";

const TABS = [
  ["profile", "Profile"],
  ["usage", "Usage"],
  ["security", "Security"],
];

export default function AccountPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const wanted = params.get("tab");
  const tab = TABS.some(([value]) => value === wanted) ? wanted! : "profile";
  if (!user) return null;

  return (
    <Page title="Settings" description={user.email} className="max-w-4xl">
      <Tabs value={tab} onValueChange={(value) => setParams({ tab: value }, { replace: true })}>
        <TabsList className="mb-4">
          {TABS.map(([value, label]) => (
            <TabsTrigger key={value} value={value} className="px-4">
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="profile" className="grid gap-4">
          <Section title="Your name" text="Shown in your library.">
            <SaveForm
              action="Save"
              saved="Name saved"
              save={(form) => api.changeName(String(form.get("name")))}
            >
              <FormField label="Name" name="name" defaultValue={user.name} autoComplete="name" maxLength={80} />
            </SaveForm>
          </Section>
          <Section title="Delete account" text="Deletes your PDFs, lessons, chats and flashcards too.">
            <DeleteAccount />
          </Section>
        </TabsContent>

        <TabsContent value="usage">
          <Section title="Free plan" text="Questions start again from zero every day.">
            <Usage />
          </Section>
        </TabsContent>

        <TabsContent value="security" className="grid gap-4">
          <Section
            title="Password"
            text={
              user.has_password
                ? "Changing it logs you out everywhere else."
                : "You log in with Google. Add a password to log in with your email too."
            }
          >
            <SaveForm
              action={user.has_password ? "Change password" : "Add password"}
              saved="Password saved"
              save={(form) => api.changePassword(String(form.get("current") ?? ""), String(form.get("new")))}
            >
              {user.has_password && (
                <FormField
                  label="Current password"
                  name="current"
                  type="password"
                  autoComplete="current-password"
                />
              )}
              <FormField
                label="New password"
                name="new"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                hint="At least 8 characters."
              />
            </SaveForm>
          </Section>
          <Section title="Google" text="Use your Google account to log in to this account.">
            <GoogleConnection />
          </Section>
        </TabsContent>
      </Tabs>
    </Page>
  );
}
