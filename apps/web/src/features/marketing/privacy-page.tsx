"use client";

import Link from "next/link";

import {
  Callout,
  LegalDoc,
  type LegalSection,
} from "@/components/marketing/legal-doc";
import { routes } from "@/constants/routes";

const sections: LegalSection[] = [
  {
    id: "scope",
    title: "Who we are and what this covers",
    body: (
      <p>
        This Privacy Policy explains how CommuCircle (&ldquo;we&rdquo;,
        &ldquo;us&rdquo;) collects, uses, shares and protects personal
        information when you use our website and web app (the
        &ldquo;Service&rdquo;). It should be read with our{" "}
        <Link href={routes.terms}>Terms of Service</Link>.
      </p>
    ),
  },
  {
    id: "collect",
    title: "Information we collect",
    body: (
      <>
        <h3>Information you give us</h3>
        <ul>
          <li>
            <b>Account details:</b> name, email address, password (never stored
            in plain text), and profile photo.
          </li>
          <li>
            <b>Commute details:</b> your home and destination areas, routes,
            stops, pickup and drop-off points, the days and times you travel,
            and preferences such as walking distance, pace or quiet rides.
          </li>
          <li>
            <b>Captain and driver details:</b> CNIC number and images, driving
            licence details and photo, years of experience, vehicle make, model,
            year, colour, registration number and photos, seats, fuel and
            pricing settings.
          </li>
          <li>
            <b>Optional details:</b> links to social profiles, and bank account
            name, bank and IBAN if you choose to add them for receiving cost
            shares.
          </li>
          <li>
            <b>Communications:</b> messages you send through the contact form or
            by email, and reports you make about other members.
          </li>
          <li>
            <b>Hire a driver requests:</b> vehicle, route, shift, budget and
            requirements you enter.
          </li>
        </ul>
        <h3>Information from Google sign-in</h3>
        <p>
          If you sign in with Google, Google shares your name, email address and
          profile picture with us. We do not receive your Google password.
        </p>
        <h3>Information collected automatically</h3>
        <ul>
          <li>
            <b>Location:</b> if you allow it, your device location, used to help
            you set routes and stops. You can refuse or withdraw this in your
            browser settings.
          </li>
          <li>
            <b>Usage and device data:</b> pages viewed, actions taken, IP
            address, browser and device type, and error logs.
          </li>
          <li>
            <b>Cookies and local storage:</b> to keep you signed in, remember
            your choices, and, only if you accept, for analytics. See section 7.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "use",
    title: "How we use your information",
    body: (
      <ul>
        <li>to create and run your account and the Service;</li>
        <li>
          to match you with members whose routes, times and preferences fit
          yours, and to show your profile to them;
        </li>
        <li>
          to verify Captains and drivers, and to keep the community safe,
          including investigating reports and preventing fraud and misuse;
        </li>
        <li>
          to send you service messages, such as email verification, password
          resets, match and request updates;
        </li>
        <li>to answer your questions and requests;</li>
        <li>to understand how the Service is used and to improve it;</li>
        <li>
          to comply with the law and respond to lawful requests from
          authorities.
        </li>
      </ul>
    ),
  },
  {
    id: "visible",
    title: "What other members can see",
    body: (
      <>
        <p>
          To make matching possible, members you may travel with can see parts
          of your profile, such as your name, photo, general area and stops,
          travel times and, for Captains, vehicle make, model, colour and number
          plate.
        </p>
        <Callout>
          Your CNIC, licence images, email address, bank details and exact home
          address are <b>not</b> shown on your profile. Identity documents are
          seen only by our review team.
        </Callout>
      </>
    ),
  },
  {
    id: "share",
    title: "When we share information",
    body: (
      <>
        <p>We do not sell your personal information. We share it only:</p>
        <ul>
          <li>
            <b>with other members,</b> as described in section 4;
          </li>
          <li>
            <b>with service providers</b> who host our systems, store files,
            send email, provide maps, routing and place search, or provide
            analytics, acting on our instructions;
          </li>
          <li>
            <b>for safety and the law:</b> with police or other authorities
            where required by law, or where we believe in good faith it is
            necessary to prevent harm or investigate a serious incident;
          </li>
          <li>
            <b>in a business change,</b> such as a merger or acquisition,
            subject to this Policy;
          </li>
          <li>
            <b>with your consent,</b> for any other purpose.
          </li>
        </ul>
        <p>
          Some providers may process information outside Pakistan. Where they
          do, we take reasonable steps to make sure it is protected.
        </p>
      </>
    ),
  },
  {
    id: "keep",
    title: "How long we keep it",
    body: (
      <p>
        We keep your information for as long as your account is open and as
        needed to provide the Service. When you close your account we delete or
        anonymise your personal information within a reasonable period, except
        where we need to keep some of it to resolve disputes, handle safety
        reports, prevent fraud, or meet legal obligations.
      </p>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and analytics",
    body: (
      <>
        <p>
          We use essential cookies and local storage to keep you signed in and
          remember settings such as your cookie choice. These are needed for the
          Service to work.
        </p>
        <p>
          With your consent, we use Google Analytics to understand how the
          website is used, with IP anonymisation turned on. Analytics does not
          load until you accept it in the cookie banner, and you can change your
          choice by clearing your browser&apos;s site data.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <p>
        We use reasonable technical and organisational measures to protect your
        information, including encrypted connections, secure password storage
        and restricted access to identity documents. No system is completely
        secure, and we cannot guarantee the security of information sent over
        the internet. Please use a strong, unique password.
      </p>
    ),
  },
  {
    id: "rights",
    title: "Your choices and rights",
    body: (
      <>
        <p>You can:</p>
        <ul>
          <li>
            view and update most of your information in your account settings;
          </li>
          <li>
            hide yourself from walking partner matches, and turn off location
            access;
          </li>
          <li>ask for a copy of the personal information we hold about you;</li>
          <li>
            ask us to correct or delete your information, or close your account;
          </li>
          <li>withdraw consent where we rely on it, such as for analytics.</li>
        </ul>
        <p>
          Email{" "}
          <a href="mailto:privacy@commucircle.com">privacy@commucircle.com</a>{" "}
          from the address on your account. We may need to confirm your identity
          before acting on a request.
        </p>
      </>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <p>
        The Service is for people aged 18 and over. We do not knowingly collect
        information from anyone under 18. If you believe a child has given us
        information, contact us and we will delete it.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        We may update this Policy from time to time. We will show the date of
        the latest version at the top of this page, and tell you by email or in
        the app if a change is significant.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <p>
        Privacy questions or requests:{" "}
        <a href="mailto:privacy@commucircle.com">privacy@commucircle.com</a>.
        Anything else:{" "}
        <a href="mailto:hello@commucircle.com">hello@commucircle.com</a>.
      </p>
    ),
  },
];

export function PrivacyPage() {
  return (
    <LegalDoc
      eyebrow="Legal"
      title="Privacy Policy"
      summary={
        <p>
          We collect what we need to match you with people on your road and to
          keep the community safe. We don&apos;t sell your data, and your ID
          documents are never shown to other members.
        </p>
      }
      updated="December 17, 2026"
      sections={sections}
      current={routes.privacy}
    />
  );
}
