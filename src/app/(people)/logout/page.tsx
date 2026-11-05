import { PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/ui/form";
import { logoutAction } from "../actions";

export default function LogoutPage() {
  return (
    <>
      <PageHeader eyebrow="Session" title="Sign out" />
      <div className="wrap py-12">
        <form action={logoutAction}>
          <SubmitButton pendingLabel="Signing out…">Sign out now</SubmitButton>
        </form>
      </div>
    </>
  );
}
