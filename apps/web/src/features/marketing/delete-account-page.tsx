"use client";

import Link from "next/link";

import { LegalDoc, type LegalSection } from "@/components/marketing/legal-doc";
import { routes } from "@/constants/routes";
import { DeleteAccountForm } from "@/features/marketing/delete-account-form";

const sections: LegalSection[] = [
  {
    id: "request",
    title: "Ask us to delete your account",
    body: (
      <>
        <p>
          Fill this in with the email address on your CommuCircle account. You
          don&apos;t need the app or your password.
        </p>
        <DeleteAccountForm />
        <p>
          You can also email{" "}
          <a href="mailto:privacy@commucircle.com?subject=Delete%20my%20CommuCircle%20account">
            privacy@commucircle.com
          </a>{" "}
          from the address on your account.
        </p>
      </>
    ),
  },
  {
    id: "in-the-app",
    title: "From the CommuCircle app",
    body: (
      <ol>
        <li>Open the CommuCircle app and sign in.</li>
        <li>
          Go to <b>Profile</b>.
        </li>
        <li>
          Tap <b>Delete account</b>, tick the box and press{" "}
          <b>Request deletion</b>.
        </li>
      </ol>
    ),
  },
  {
    id: "next",
    title: "What happens next",
    body: (
      <>
        <p>
          A person on our team reads your request. We may email you to confirm
          the account is yours before we delete anything. We&apos;ll write to
          you once it&apos;s done.
        </p>
        <p>
          Accepted rides will be cancelled. Deleting an account can&apos;t be
          undone.
        </p>
      </>
    ),
  },
  {
    id: "deleted",
    title: "What is deleted, and what may be kept",
    body: (
      <>
        <p>
          We delete or anonymise your personal information within a reasonable
          period:
        </p>
        <ul>
          <li>your name, email, phone number and profile photo</li>
          <li>your CNIC details, and any licence and vehicle details</li>
          <li>your home and work areas, routes and timings</li>
          <li>your ride requests and messages</li>
        </ul>
        <p>
          We may keep some records where we need them to resolve disputes,
          handle safety reports, prevent fraud or meet the law. The{" "}
          <Link href={routes.privacy}>Privacy Policy</Link> explains this in
          full.
        </p>
      </>
    ),
  },
];

export function DeleteAccountPage() {
  return (
    <LegalDoc
      eyebrow="Your account"
      title="Delete your CommuCircle account"
      summary={
        <p>
          You can ask us to delete your account and personal data at any time,
          here or in the app.
        </p>
      }
      updated="December 25, 2026"
      sections={sections}
      current={routes.deleteAccount}
    />
  );
}
