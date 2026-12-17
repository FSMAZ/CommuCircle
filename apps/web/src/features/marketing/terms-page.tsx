"use client";

import Link from "next/link";

import {
  Callout,
  LegalDoc,
  type LegalSection,
} from "@/components/marketing/legal-doc";
import { routes } from "@/constants/routes";

export const TERMS_UPDATED = "December 17, 2026";

const sections: LegalSection[] = [
  {
    id: "agreement",
    title: "About these terms",
    body: (
      <>
        <p>
          These Terms of Service (&ldquo;Terms&rdquo;) are an agreement between
          you and CommuCircle (&ldquo;CommuCircle&rdquo;, &ldquo;we&rdquo;,
          &ldquo;us&rdquo;). They apply to our website, web app and any related
          services (together, the &ldquo;Service&rdquo;).
        </p>
        <p>
          By creating an account or using the Service you confirm that you have
          read and accept these Terms, our{" "}
          <Link href={routes.privacy}>Privacy Policy</Link> and our{" "}
          <Link href={routes.guidelines}>Community Guidelines</Link>. If you do
          not agree, please do not use the Service.
        </p>
      </>
    ),
  },
  {
    id: "what-we-are",
    title: "What CommuCircle is, and is not",
    body: (
      <>
        <p>
          CommuCircle is an online platform that helps people who travel the
          same route at similar times find each other, so they can share a car,
          walk together, or arrange a private driver. We provide the technology
          to match, introduce and communicate.
        </p>
        <Callout tone="warn">
          <b>
            CommuCircle is not a transport provider, taxi service, carrier,
            employer or employment agency.
          </b>{" "}
          We do not own or operate vehicles, we do not employ Captains or
          drivers, and we are not a party to any arrangement made between
          members. Every ride, walk or driving arrangement is made directly
          between the members involved, at their own discretion and risk.
        </Callout>
        <p>
          Words used on the Service: a <b>Captain</b> is a member who offers
          seats in a vehicle on a trip they are already making; a <b>Circler</b>{" "}
          is a member who requests a seat; a <b>walking partner</b> is a member
          who walks part of a route with another member; a <b>driver</b> in the
          Hire a Driver service is an individual who offers to drive a car
          owner&apos;s vehicle.
        </p>
      </>
    ),
  },
  {
    id: "eligibility",
    title: "Who can use the Service",
    body: (
      <>
        <p>To use the Service you must:</p>
        <ul>
          <li>be at least 18 years old;</li>
          <li>
            be able to enter into a binding agreement under the laws that apply
            to you;
          </li>
          <li>
            provide accurate, current and complete information, and keep it up
            to date;
          </li>
          <li>
            not have had a CommuCircle account suspended or removed previously,
            unless we have agreed otherwise.
          </li>
        </ul>
        <p>
          To act as a Captain or driver you must, in addition, hold a valid
          driving licence for the vehicle you drive, and the vehicle must be
          lawfully registered, roadworthy, insured as required by law, and used
          with the permission of its owner.
        </p>
      </>
    ),
  },
  {
    id: "account",
    title: "Your account",
    body: (
      <>
        <p>
          You may sign up with an email address and password or with Google. You
          are responsible for keeping your login details confidential and for
          all activity under your account. Tell us immediately at{" "}
          <a href="mailto:hello@commucircle.com">hello@commucircle.com</a> if
          you think your account has been used without your permission.
        </p>
        <p>
          One person may hold one account. Accounts are personal and may not be
          shared, sold or transferred. You must not impersonate anyone or create
          an account using another person&apos;s identity, photo or documents.
        </p>
      </>
    ),
  },
  {
    id: "verification",
    title: "Verification and its limits",
    body: (
      <>
        <p>
          We ask Captains to submit their CNIC, vehicle details, number plate
          and photos, and we review these before a Captain is approved. We may
          ask any member for further information, and we may refuse, suspend or
          withdraw approval at our discretion.
        </p>
        <Callout tone="warn">
          Verification is a reasonable check of the documents and photos
          supplied to us at a point in time. It is <b>not</b> a guarantee of a
          person&apos;s identity, character, criminal record, driving ability,
          the condition of a vehicle, or their future behaviour. Documents can
          be forged and circumstances can change. You remain responsible for
          your own judgement about who you travel with.
        </Callout>
      </>
    ),
  },
  {
    id: "rides",
    title: "Sharing rides",
    body: (
      <>
        <h3>Captains agree to</h3>
        <ul>
          <li>
            only offer seats on trips they are genuinely making for their own
            purposes;
          </li>
          <li>
            drive safely and lawfully, observe traffic laws, and never drive
            under the influence of alcohol or drugs, or while unfit to drive;
          </li>
          <li>
            use only the vehicle and number plate approved on their profile;
          </li>
          <li>
            keep their licence, registration, token tax and insurance valid;
          </li>
          <li>
            not carry more passengers than the vehicle&apos;s seats with
            seatbelts.
          </li>
        </ul>
        <h3>Circlers agree to</h3>
        <ul>
          <li>
            be at the agreed stop on time and let the Captain know early if
            plans change;
          </li>
          <li>
            check that the driver and number plate match the profile before
            getting in;
          </li>
          <li>treat the Captain, other riders and the vehicle with respect.</li>
        </ul>
        <h3>Cancelling</h3>
        <p>
          Either member may decline or cancel an arrangement. Please cancel as
          early as you can. Repeated late cancellations or no-shows may lead to
          restrictions on your account.
        </p>
      </>
    ),
  },
  {
    id: "costs",
    title: "Costs and payments between members",
    body: (
      <>
        <p>
          Members may agree to share the running costs of a trip, such as fuel.
          Any contribution is agreed and settled directly between members, for
          example in cash or by mobile wallet. Unless we tell you otherwise in
          writing,{" "}
          <b>CommuCircle does not collect, hold or transfer these payments</b>{" "}
          and is not responsible for any amount owed between members.
        </p>
        <p>
          A contribution must not exceed the reasonable cost of the trip.
          Captains must not use the Service to operate a commercial passenger
          service or to make a profit. You are responsible for complying with
          any transport, licensing or tax rules that apply to you.
        </p>
        <p>
          Some features may show suggested amounts, such as a per-kilometre
          estimate. These are guides only.
        </p>
      </>
    ),
  },
  {
    id: "walking",
    title: "Walking partners",
    body: (
      <p>
        The walking partner feature introduces members who walk a similar
        stretch at a similar time. Meet in public places, stay on routes you
        know, and stop the arrangement at any time if you feel uncomfortable.
        CommuCircle does not supervise or accompany walks.
      </p>
    ),
  },
  {
    id: "hire",
    title: "Hire a driver",
    body: (
      <>
        <p>
          The Hire a Driver service is offered in early access. It lets car
          owners describe what they need and helps introduce them to drivers.
          Availability is limited and may change.
        </p>
        <p>
          Any working arrangement, including pay, hours, leave, fuel, insurance
          and responsibility for the vehicle, is agreed solely between the car
          owner and the driver. CommuCircle is not the employer of any driver
          and is not responsible for wages, benefits, taxes, or the performance
          of either party. Car owners should carry out their own checks,
          including references and original documents, before hiring.
        </p>
      </>
    ),
  },
  {
    id: "conduct",
    title: "Things you must not do",
    body: (
      <>
        <p>
          You must follow our{" "}
          <Link href={routes.guidelines}>Community Guidelines</Link>. In
          particular, you must not:
        </p>
        <ul>
          <li>harass, threaten, abuse, discriminate against or harm anyone;</li>
          <li>
            post false, misleading or someone else&apos;s information or photos;
          </li>
          <li>
            use the Service for any unlawful purpose, including carrying illegal
            goods;
          </li>
          <li>
            contact members for reasons unrelated to commuting, such as selling
            or recruiting;
          </li>
          <li>
            scrape, copy, reverse-engineer, overload or interfere with the
            Service or its security;
          </li>
          <li>
            create accounts by automated means or get around a suspension.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "content",
    title: "Your content",
    body: (
      <p>
        You keep ownership of the photos, text and other content you add. You
        give CommuCircle a non-exclusive, royalty-free licence to host, store,
        display and process that content as needed to run, secure and improve
        the Service, including showing your profile to members you may match
        with. You confirm that you have the right to share it.
      </p>
    ),
  },
  {
    id: "safety-reports",
    title: "Safety, reports and emergencies",
    body: (
      <>
        <Callout>
          <b>In an emergency, contact the authorities first:</b> Police 15,
          Rescue 1122. CommuCircle is not an emergency service and cannot
          dispatch help.
        </Callout>
        <p>
          You can report a member from inside the app or by emailing{" "}
          <a href="mailto:hello@commucircle.com?subject=Safety">
            hello@commucircle.com
          </a>
          . We review reports and may take any action we consider appropriate,
          including warning, restricting, suspending or removing accounts, and
          sharing information with law enforcement where the law requires or
          permits it.
        </p>
      </>
    ),
  },
  {
    id: "risk",
    title: "Your risk and our disclaimers",
    body: (
      <>
        <p>
          Travelling with other people involves risks, including road traffic
          accidents, injury, loss of or damage to property, delay, and the
          conduct of other people. You accept that you use the Service and take
          part in any ride, walk or hiring arrangement at your own risk.
        </p>
        <p>
          The Service is provided &ldquo;as is&rdquo; and &ldquo;as
          available&rdquo;. To the fullest extent permitted by law, we make no
          promise that:
        </p>
        <ul>
          <li>you will find a match, or that a match will turn up;</li>
          <li>information provided by members is accurate or complete;</li>
          <li>maps, routes, times or cost estimates are accurate;</li>
          <li>the Service will be uninterrupted, secure or free of errors.</li>
        </ul>
        <p>
          Insurance for a vehicle and its occupants is the responsibility of the
          vehicle&apos;s owner and driver. CommuCircle does not provide any
          insurance cover.
        </p>
      </>
    ),
  },
  {
    id: "liability",
    title: "Limits on our liability",
    body: (
      <>
        <p>
          To the fullest extent permitted by law, CommuCircle is not liable for
          any loss, injury, damage or claim arising from the acts or omissions
          of any member or third party, or from any ride, walk or arrangement
          made through the Service; nor for any indirect, incidental or
          consequential loss, or loss of profits, data or opportunity.
        </p>
        <p>
          Where we are found liable, our total liability to you in connection
          with the Service is limited to the amount you have paid us, if
          anything, in the twelve months before the claim. Nothing in these
          Terms limits liability that cannot be limited by law, including for
          death or personal injury caused by our own negligence, or for fraud.
        </p>
        <p>
          You agree to compensate CommuCircle for any loss or claim caused by
          your breach of these Terms or your misuse of the Service.
        </p>
      </>
    ),
  },
  {
    id: "ending",
    title: "Suspension and closing your account",
    body: (
      <p>
        You may stop using the Service and ask us to close your account at any
        time. We may suspend or close an account, or remove content, if we
        reasonably believe these Terms or the Community Guidelines have been
        broken, to protect members, or where required by law. Sections that by
        their nature should continue, including those on risk, liability and
        disputes, continue after your account is closed.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to the Service and these terms",
    body: (
      <p>
        We may change, add or remove features, and we may update these Terms. If
        a change is significant we will tell you by email or in the app before
        it takes effect. Continuing to use the Service after a change takes
        effect means you accept the updated Terms.
      </p>
    ),
  },
  {
    id: "law",
    title: "Governing law and disputes",
    body: (
      <p>
        These Terms are governed by the laws of the Islamic Republic of
        Pakistan. If you have a complaint, please contact us first so we can try
        to resolve it informally. Disputes that cannot be resolved this way will
        be subject to the jurisdiction of the competent courts of Pakistan.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <p>
        Questions about these Terms:{" "}
        <a href="mailto:hello@commucircle.com">hello@commucircle.com</a>, or use
        our <Link href={routes.contact}>contact page</Link>.
      </p>
    ),
  },
];

export function TermsPage() {
  return (
    <LegalDoc
      eyebrow="Legal"
      title="Terms of Service"
      summary={
        <p>
          The rules for using CommuCircle. In short: we help people who share a
          road find each other; we don&apos;t run the rides. Each member is
          responsible for how they travel and who they travel with.
        </p>
      }
      updated={TERMS_UPDATED}
      sections={sections}
      current={routes.terms}
    />
  );
}
