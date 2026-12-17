# Brief: CommuCircle on a phone's browser

CommuCircle (Karachi) matches people who commute the same corridor every day:
drivers share empty seats ("Captains"), riders join a circle, and people can find a
walking partner. It is a **website / web app** (Next.js), not a native app. You are
testing it in the phone browser that your persona's device emulates.

Follow AGENT_BRIEF.md for tools, rules and the report format. This brief only tells
you what to cover. Budget: about 35 actions.

## Account
- Sign up with `<persona>@example.com` (never a real address) and a password of
  12+ characters. Display name: your persona's first name.
- If the site asks for a mobile number, use `0300` followed by 7 random digits.
- If an e-mail code is required and you cannot read mail, report it as a blocker
  for a real new user only if there is no way forward; then go back and explore the
  public pages instead.

## Cover, in this order
1. Home page: can you tell in 10 seconds what CommuCircle is and how to start?
   Open the menu, visit Safety, FAQ and Contact. Check the footer.
2. Sign up, then onboarding: name, phone, "I have a car" vs "I need a seat",
   home and work location on the map (search a Karachi area such as
   "Gulshan-e-Iqbal" and "Clifton"), weekly schedule.
3. The dashboard you land on: every tab (rides / circle / chat / walking /
   settings, whichever exist). Open one conversation and send a long message.
4. As a driver persona: create a daily route (pickup, drop-off, seats, days).
   As a rider persona: look for rides and open one ride's details.
5. Sign out, sign back in, reload the page: is the session kept?

## Look hard at
- Text or buttons cut off, anything wider than the screen, a sticky bar that hides content.
- The on-screen keyboard hiding the field you are typing in (chat, forms).
- The map: can you pan, zoom and pick a point with a finger? Do controls overlap?
- Dialogs and sheets: can you close them, and do they fit on the screen?
- Missing feedback after a tap (nothing happens, no spinner, no error).
- Anything left untranslated or mirrored wrongly for your locale.

Never enter real personal data, payment details or real phone numbers.
