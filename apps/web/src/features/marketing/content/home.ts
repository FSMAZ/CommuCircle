import { routes } from "@/constants/routes";

export const homeCopy = {
  hero: {
    headline: "Move together.",
    subline: "A more human way to share everyday journeys.",
    body: "Connect with people heading your way, share everyday commutes, and make the journey feel a little less alone.",
    eyebrow: "Now live across Pakistan",
    primaryCta: "Sign up",
    secondaryCta: "Sign in",
  },
  humanConnection: {
    eyebrow: "The quiet truth",
    title: "Your commute is already shared.",
    paragraphs: [
      "Every morning, thousands of people travel along the same roads, past the same turns, through the same neighbourhoods, toward similar destinations.",
      "Most of us make that journey alone, even when someone nearby is heading the same way. Not because we don't care about company, but because we never had a calm way to connect.",
      "CommuCircle is built for that everyday overlap: real routes, real schedules, real people in Pakistan who simply want the drive to feel a little more human.",
    ],
    image: "/images/landing/cc-morning-commute.jpg",
    imageAlt: "Morning street in Pakistan with commuters starting their day",
  },
  howItWorks: {
    eyebrow: "How it works",
    title: "Four simple steps toward a shared journey.",
    steps: [
      {
        title: "Choose your journey",
        body: "Tell us where your day begins and where you're headed: home, work, campus, or anywhere in between.",
      },
      {
        title: "Set your schedule",
        body: "Share the days and times you travel. CommuCircle works around the rhythm you already live.",
      },
      {
        title: "Connect with people going your way",
        body: "Find Captains with seats to spare, or Circlers looking for a seat along a route that already exists.",
      },
      {
        title: "Move together",
        body: "Share the road with people on a similar path: familiar faces, clearer expectations, less isolation in traffic.",
      },
    ],
    image: "/images/landing/cc-dawn-journey.jpg",
    imageAlt: "Open road at dawn suggesting a calm shared commute",
  },
  roles: {
    eyebrow: "Two sides, one road",
    title: "Captain or Circler. Same road, different seat.",
    captain: {
      label: "Captain",
      title: "Already driving your route?",
      body: "Share your empty seats with people heading your way. Same roads you take every day, with room for someone who belongs on the journey.",
      image: "/images/landing/cc-captain-drive.jpg",
      imageAlt: "Car on a daily commute route",
    },
    circler: {
      label: "Circler",
      title: "Heading the same way?",
      body: "Find a seat with someone already making the journey. No theatrics, just a calmer way to travel alongside people going your direction.",
      image: "/images/landing/cc-circler-ride.jpg",
      imageAlt: "Passenger perspective of a shared commute",
    },
  },
  trust: {
    eyebrow: "Trust & safety",
    title: "Built for people you can recognise.",
    description:
      "CommuCircle is designed around accountability, verification, and community behaviour, not anonymous one-off rides.",
    points: [
      {
        title: "Profiles that feel real",
        body: "Members build a clear identity before they share a seat: names, context, and the details that help you know who you're travelling with.",
      },
      {
        title: "Verification where it matters",
        body: "Email, phone, and profile checks give everyone a clearer starting point before a journey is shared.",
      },
      {
        title: "Community behaviour",
        body: "Reviews and reporting help the circle stay respectful, because shared commutes work when people feel accountable to each other.",
      },
      {
        title: "Safer shared journeys",
        body: "Recurring routes, familiar schedules, and transparent expectations, so the journey feels considered, not rushed.",
      },
    ],
    image: "/images/landing/cc-trust-community.jpg",
    imageAlt: "People together in natural light",
  },
  community: {
    eyebrow: "Community vision",
    title: "Every commute is a network.",
    paragraphs: [
      "A morning drive is never just A to B. It's neighbourhoods, workplaces, campuses, and the small routines that connect them.",
      "When everyday journeys overlap, communities grow quieter and stronger: fewer empty seats, more familiar faces, roads that feel a little less anonymous.",
      "CommuCircle is for Pakistan's daily commuters who believe sharing a route can be dignified, warm, and worth showing up for.",
    ],
    links: [
      {
        title: "For companies",
        body: "Bring calmer commutes to your workplace.",
        href: routes.companies,
      },
      {
        title: "For universities",
        body: "Help students and staff travel with more confidence.",
        href: routes.universities,
      },
    ],
  },
  join: {
    eyebrow: "Join the circle",
    title: "Your commute starts here.",
    body: "Create your account, set your route and weekly schedule, and find people already heading your way.",
    primaryCta: "Sign up",
    secondaryCta: "Sign in",
  },
  faqs: [
    {
      q: "Is CommuCircle live?",
      a: "Yes, it's live. Sign up, fill in your profile, add your route and the days you travel, and you can start matching straight away.",
    },
    {
      q: "What's a Captain and what's a Circler?",
      a: "A Captain is the one driving, with a seat or two to spare. A Circler is the one looking for that seat. You can be either, and switch whenever you like.",
    },
    {
      q: "What are routes and stops?",
      a: "Your route is the road you take most days. Stops are the points along it where someone can get in or out. Captains set both before anyone is matched.",
    },
    {
      q: "Will I be riding with strangers?",
      a: "Not for long. Matches come from overlapping routes and timings, usually through the same office, campus or neighbourhood, and you see a profile before you agree to anything.",
    },
    {
      q: "How do I get started?",
      a: "Make a free account, tell us about your commute and set your weekly schedule. Your dashboard will show who's heading your way.",
    },
  ],
} as const;
