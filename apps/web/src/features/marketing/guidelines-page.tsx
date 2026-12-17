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
    id: "spirit",
    title: "The idea behind these guidelines",
    body: (
      <p>
        CommuCircle works because people trust the person at the stop. These
        guidelines describe what we expect from every member, Captain, Circler,
        walking partner, car owner and driver. They form part of our{" "}
        <Link href={routes.terms}>Terms of Service</Link>. Breaking them can
        lead to your account being restricted or removed.
      </p>
    ),
  },
  {
    id: "be-real",
    title: "Be who you say you are",
    body: (
      <ul>
        <li>Use your real name and a clear, recent photo of yourself.</li>
        <li>
          Only submit your own documents. Never use someone else&apos;s CNIC,
          licence or photos.
        </li>
        <li>
          Captains drive only the car and plate approved on their profile. If
          you change car, update it first.
        </li>
        <li>One account per person.</li>
      </ul>
    ),
  },
  {
    id: "respect",
    title: "Respect everyone",
    body: (
      <>
        <p>
          Treat others the way you would want your sister, father or friend to
          be treated. We have zero tolerance for:
        </p>
        <ul>
          <li>
            harassment of any kind, including unwanted comments, contact or
            advances;
          </li>
          <li>threats, violence, or intimidation;</li>
          <li>
            discrimination based on gender, religion, sect, ethnicity, language,
            disability or background;
          </li>
          <li>
            sharing another member&apos;s personal details, photos or location
            without consent;
          </li>
          <li>contacting a member after they have asked you to stop.</li>
        </ul>
        <Callout tone="warn">
          Sexual harassment, threats or violence lead to permanent removal and
          may be reported to the police.
        </Callout>
      </>
    ),
  },
  {
    id: "drive-safe",
    title: "Drive safely and lawfully",
    body: (
      <ul>
        <li>
          Hold a valid licence, and keep registration, token tax and insurance
          up to date.
        </li>
        <li>
          Follow traffic laws and speed limits. Make sure everyone wears a
          seatbelt.
        </li>
        <li>
          Never drive after taking alcohol or drugs, or when you are too tired.
        </li>
        <li>No phone use while driving, except hands-free navigation.</li>
        <li>Keep the car clean, roadworthy and within its seating capacity.</li>
        <li>Stick to the agreed route and stops. Ask before making detours.</li>
      </ul>
    ),
  },
  {
    id: "ride-well",
    title: "Be a good passenger",
    body: (
      <ul>
        <li>
          Be at the stop on time. If you can&apos;t make it, tell the Captain as
          early as possible.
        </li>
        <li>Check the face and the plate before you get in.</li>
        <li>
          Ask before eating, smoking, changing the music, the AC or the windows.
          Smoking in someone else&apos;s car needs everyone&apos;s agreement.
        </li>
        <li>Keep phone calls short and quiet.</li>
      </ul>
    ),
  },
  {
    id: "money",
    title: "Keep money fair and simple",
    body: (
      <ul>
        <li>
          Agree the contribution and how it will be paid before the first ride.
        </li>
        <li>
          A contribution covers running costs such as fuel. It must not be a
          profit.
        </li>
        <li>
          Pay on time, as agreed. Never ask for, or send, money before you have
          met.
        </li>
        <li>
          No surprise charges, tips demanded, or changes to the amount mid-trip.
        </li>
      </ul>
    ),
  },
  {
    id: "commitments",
    title: "Keep your commitments",
    body: (
      <p>
        People plan their mornings around you. Cancel early if you must, and
        don&apos;t accept requests you are not sure you can keep. Repeated
        no-shows or last-minute cancellations may lead to restrictions on your
        account.
      </p>
    ),
  },
  {
    id: "not-allowed",
    title: "Not allowed on CommuCircle",
    body: (
      <ul>
        <li>Running a taxi or commercial passenger service.</li>
        <li>Carrying illegal goods, weapons or anything dangerous.</li>
        <li>
          Selling, advertising, recruiting or promoting anything to members.
        </li>
        <li>Fake profiles, fake reviews, spam, or misleading information.</li>
        <li>
          Using the Service to meet people for anything other than commuting.
        </li>
        <li>Trying to get around a suspension or ban.</li>
      </ul>
    ),
  },
  {
    id: "report",
    title: "If something goes wrong",
    body: (
      <>
        <Callout>
          <b>Emergency? Call first:</b> Police 15, Rescue 1122. Then tell us.
        </Callout>
        <p>
          You can step out of any arrangement at any time, without giving a
          reason. To report a member, use the report option in the app or email{" "}
          <a href="mailto:hello@commucircle.com?subject=Safety">
            hello@commucircle.com
          </a>{" "}
          with &ldquo;Safety&rdquo; in the subject. Include dates, times and
          what happened. Reports are handled confidentially.
        </p>
        <p>
          False or malicious reports are themselves a breach of these
          guidelines.
        </p>
      </>
    ),
  },
  {
    id: "enforcement",
    title: "What we do when guidelines are broken",
    body: (
      <>
        <p>
          Depending on how serious it is, we may give a warning, limit features,
          suspend the account while we look into it, or remove it permanently.
          For serious incidents we may share information with the police where
          the law requires or allows it.
        </p>
        <p>
          If you think we got a decision wrong, write to us and a person will
          look at it again.
        </p>
      </>
    ),
  },
];

export function GuidelinesPage() {
  return (
    <LegalDoc
      eyebrow="Community"
      title="Community Guidelines"
      summary={
        <p>
          Be real, be respectful, be on time, and keep everyone safe. The
          details are below, and they apply to every member, every ride and
          every walk.
        </p>
      }
      updated="December 17, 2026"
      sections={sections}
      current={routes.guidelines}
    />
  );
}
