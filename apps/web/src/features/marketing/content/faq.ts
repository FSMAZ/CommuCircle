/**
 * FAQ copy. Used by the FAQ page and its FAQPage structured data, so keep
 * answers plain text (no markup).
 */
export type FaqGroup = {
  id: string;
  title: string;
  blurb: string;
  items: { q: string; a: string }[];
};

export const faqGroups: FaqGroup[] = [
  {
    id: "getting-started",
    title: "Getting started",
    blurb: "What CommuCircle is and how to begin.",
    items: [
      {
        q: "What is CommuCircle?",
        a: "CommuCircle connects people who make the same journey at the same time, so they can share one car instead of taking four. Drivers with spare seats are called Captains; people looking for a seat are called Circlers. There is also a walking partner option for the last stretch on foot.",
      },
      {
        q: "How is this different from Careem or Uber?",
        a: "Ride-hailing sends a driver to you for a fare. On CommuCircle you share a trip someone is already making, split the running costs, and usually ride with the same people from your office, campus or area. There is no surge pricing.",
      },
      {
        q: "Is CommuCircle live?",
        a: "Yes. You can sign up, fill in your profile, add your route and the days you travel, and start matching straight away.",
      },
      {
        q: "Is it free to join?",
        a: "Yes. Creating an account, adding your route and seeing who travels your way is free.",
      },
      {
        q: "Where does it work?",
        a: "You can sign up from anywhere in Pakistan. How many matches you see depends on how many people already travel your route, so it grows as more people from your office, campus or area join.",
      },
      {
        q: "How do I get started?",
        a: "Make a free account, confirm your email, tell us about your commute and set your weekly schedule. Your dashboard then shows who is heading your way.",
      },
    ],
  },
  {
    id: "riding",
    title: "Riding and matching",
    blurb: "Captains, Circlers, routes and stops.",
    items: [
      {
        q: "What is a Captain and what is a Circler?",
        a: "A Captain is the one driving, with a seat or two to spare. A Circler is the one looking for that seat. You can be either, and switch whenever you like: drive on Monday, ride on Thursday.",
      },
      {
        q: "What are routes and stops?",
        a: "Your route is the road you take most days. Stops are the points along it where someone can get in or out. Captains set both, so riders join at places already on the Captain's way and nobody makes a detour.",
      },
      {
        q: "What is the weekly schedule?",
        a: "The days and times you travel, for example Monday to Friday, leaving at 8:15. Matching uses it so you ride with the same people most days, not a new stranger each time.",
      },
      {
        q: "How are matches made?",
        a: "We compare whole routes, not just starting points. A match is someone whose road overlaps yours, who leaves around the same time, on the same days, with a stop near you.",
      },
      {
        q: "Will I be riding with strangers?",
        a: "Not for long. Matches usually come through the same office, campus or neighbourhood, and you see a profile before you agree to anything. Most people ride with the same few faces every week.",
      },
      {
        q: "Do I have to accept every request?",
        a: "No. Nothing is fixed until both people say yes. You can decline a request, or simply not send one, without giving a reason.",
      },
    ],
  },
  {
    id: "money",
    title: "Costs and payment",
    blurb: "How the cost of the drive is shared.",
    items: [
      {
        q: "How much does a ride cost?",
        a: "There is no meter. The Captain and the Circler agree a contribution towards the running costs of the trip, such as petrol, before the first ride. It should be fair to both and never more than the real cost of the journey.",
      },
      {
        q: "How do people pay?",
        a: "Members settle between themselves, in cash or by mobile wallet such as JazzCash or Easypaisa. CommuCircle does not hold or transfer this money. Agree the amount and the method up front, and never pay before you have met.",
      },
      {
        q: "Can a Captain run it as a taxi?",
        a: "No. CommuCircle is for sharing the cost of a trip the Captain is making anyway. Charging for profit, or driving routes only to collect fares, is against our guidelines and may break transport rules in your area.",
      },
    ],
  },
  {
    id: "safety",
    title: "Safety and trust",
    blurb: "Checks, reporting and what to do if something goes wrong.",
    items: [
      {
        q: "How are Captains checked?",
        a: "Before taking anyone, a Captain sends us their CNIC, the car's make, model and colour, the number plate, and photos of themselves and the car. A person on our team reviews it and approves or rejects it. Every member also confirms their email.",
      },
      {
        q: "What should I check before getting in?",
        a: "Make sure the face and the number plate match the profile. Meet at the agreed stop, tell someone at home who you are riding with, and trust your instincts. If anything does not match, do not get in.",
      },
      {
        q: "What if something goes wrong?",
        a: "In an emergency, call Police on 15 or Rescue on 1122 first. Then report the member from inside the app or email hello@commucircle.com with Safety in the subject. Accounts that break our guidelines can be suspended or removed.",
      },
      {
        q: "Is CommuCircle responsible for the ride?",
        a: "CommuCircle helps people find each other and checks Captains, but it does not employ drivers, own cars or provide transport. Each member is responsible for their own conduct, and drivers are responsible for their vehicle, licence and insurance. The details are in our Terms of Service.",
      },
    ],
  },
  {
    id: "more",
    title: "Walking, drivers and your account",
    blurb: "The other ways to move, and your data.",
    items: [
      {
        q: "What is a walking partner?",
        a: "It pairs you with someone walking the same stretch at the same time, such as from the bus stop to the office gate, in the morning, on the way home, or both. You set where you start, the time, how far you are happy to walk and your pace.",
      },
      {
        q: "Can I hire a driver through CommuCircle?",
        a: "Hire a driver is in early access. Car owners can post what they need, such as route, shift, pay and licence requirements, and we get in touch as suitable, checked drivers join in their area. The working arrangement is between the owner and the driver.",
      },
      {
        q: "What information do you ask for?",
        a: "Every member gives a name, email, profile and the route and schedule they travel. Captains also provide their CNIC, vehicle details, plate and photos for review. See our Privacy Policy for how this is used and protected.",
      },
      {
        q: "Who can see my CNIC and documents?",
        a: "They are used to verify you and are seen by our review team. They are not shown on your profile to other members.",
      },
      {
        q: "How do I delete my account?",
        a: "Email privacy@commucircle.com from the address on your account and we will delete your account and personal data, apart from anything we must keep by law.",
      },
    ],
  },
];
