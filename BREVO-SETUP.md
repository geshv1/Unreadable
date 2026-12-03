# Quiz result email (Brevo, free plan)

The quiz result page blurs most of the result until he enters his email. Brevo's phone layout can't
add custom fields to a form, so each quiz type has its own list, form and automation:
his email goes to the form for his type, Brevo adds him to that type's list, and an automation
on that list sends him the email for his type straight away.
A type whose form link is empty in `config.js` (BREVO_FORMS) shows its result in full, with no email box.

Free plan: 300 emails a day, automations for up to 2,000 contacts, "Sent with Brevo" logo in the email.

## Set-up in Brevo (repeat for each type: Nice Guy, Overthinker, Hothead, Dreamer)

1. Contacts → Lists → create a list named after the type (e.g. `Hothead`).
2. Contacts → Forms → Create sign-up form → Full page/embedded. Name it after the type.
   - Design: leave it as it is (email only). It isn't shown on the site.
   - Lists: tick only that type's list.
   - Settings: simple confirmation (no double opt-in), reCAPTCHA off.
   - Share: copy the form's link (https://xxxx.sibforms.com/serve/...).
3. Automations → create → trigger "Contact added to list" → that type's list → "Send an email"
   with that type's subject and body below → activate.
4. Put the link in `config.js` under that type (ng / ot / hh / dr).
5. Test: take the quiz until you get that type, enter your own email, check the inbox (and spam).

Before the first email goes out, Brevo asks you to verify your phone number, and the sender needs a
verified address. Best: add geshv1.com under Senders & domains and paste the records into Porkbun → DNS,
then send from an address like georgi@geshv1.com. This keeps the email out of spam.

## Nice Guy  (config.js key: `ng`)

Subject:
```
Your full result: Nice Guy
```

Body:
```
You're a Nice Guy.
Liked by everyone. Respected by no one.

YOUR STRENGTH
Loyal. You feel what people need. People feel safe around you.

YOUR WEAKNESS
You trade respect for approval. You say yes when you mean no, then resent the person who asked.

WHAT PEOPLE USE AGAINST YOU
Guilt. One sigh, one "after everything I've done for you", and you fold.

WHAT IT COSTS YOU
Your time, your plans, your respect. Given away one yes at a time.

YOUR POTENTIAL
Empathy and loyalty. Add a spine, and you're the man people trust and follow, because his yes means something.

THE TRUTH
You keep everyone happy. Nobody's asked what you want. Not even you.

DO THIS TODAY
Say no to one small thing. No excuse, no long explanation. Just "I can't this time."

WHERE IT CHANGES
The Mind Game (Part 2 of How to Become Unreadable) shows you the guilt trip before it works, and the calm words that stop it. The Code (Part 1) gives you rules for the moments you'd normally fold.

Kindness with a spine → https://payhip.com/b/fPu7S

I wasn't born unreadable either. I walked into a boxing gym because I wanted to believe in myself. Outside, everything felt loud. In the ring, my head went quiet. The book is everything that worked, turned into a 12-week plan for your mind and body.

It's pay what you want. Pay what you think fixing this is worth to you.
Instant PDF on your phone · 14-day refund

See your result again → https://geshv1.com/

— Georgi (@geshv1)
```

## Overthinker  (config.js key: `ot`)

Subject:
```
Your full result: Overthinker
```

Body:
```
You're an Overthinker.
Sees every move. Makes none.

YOUR STRENGTH
You notice what everyone else misses: tone, timing, the look on someone's face.

YOUR WEAKNESS
You wait for a certainty that never comes, so you never move.

WHAT PEOPLE USE AGAINST YOU
Doubt. One "are you sure?" and you talk yourself out of it, even when you were right.

WHAT IT COSTS YOU
Every chance you replayed instead of took. They don't come back.

YOUR POTENTIAL
Insight and foresight. Add action, and you see the move before anyone makes it, and make yours first.

THE TRUTH
You've won every argument in your head. And missed every chance you didn't take.

DO THIS TODAY
Next time you catch yourself replaying something, do one small thing about it within 5 seconds.

WHERE IT CHANGES
The Mind Game (Part 2 of How to Become Unreadable) turns replaying into deciding: four steps, one decision, then sleep. The Blueprint (Part 4) gives your mind a scoreboard: workouts you tick off, no debate.

From thinking to moving → https://payhip.com/b/fPu7S

I wasn't born unreadable either. I walked into a boxing gym because I wanted to believe in myself. Outside, everything felt loud. In the ring, my head went quiet. The book is everything that worked, turned into a 12-week plan for your mind and body.

It's pay what you want. Pay what you think fixing this is worth to you.
Instant PDF on your phone · 14-day refund

See your result again → https://geshv1.com/

— Georgi (@geshv1)
```

## Hothead  (config.js key: `hh`)

Subject:
```
Your full result: Hothead
```

Body:
```
You're a Hothead.
Strong. And easy to control.

YOUR STRENGTH
You don't back down. You protect your people. There's real fire in you.

YOUR WEAKNESS
Whoever makes you angry controls you.

WHAT PEOPLE USE AGAINST YOU
Provocation. One comment and you do exactly what they wanted.

WHAT IT COSTS YOU
The fights you didn't need. And people who now know exactly which button to press.

YOUR POTENTIAL
Courage and drive. Add control, and nobody can rattle you. The calmest man in the room, and the one nobody wants to test.

THE TRUTH
Every time you lose it, someone else wins. And they planned it.

DO THIS TODAY
Next time something gets to you, wait 10 seconds before you answer. Just 10.

WHERE IT CHANGES
The Fighter's Mind (Part 3 of How to Become Unreadable) is ten rounds from the ring on ego, fear and pressure. You learn to stay calm when they push. The fire stays yours, and nobody can use it against you.

Fire, under control → https://payhip.com/b/fPu7S

I wasn't born unreadable either. I walked into a boxing gym because I wanted to believe in myself. Outside, everything felt loud. In the ring, my head went quiet. The book is everything that worked, turned into a 12-week plan for your mind and body.

It's pay what you want. Pay what you think fixing this is worth to you.
Instant PDF on your phone · 14-day refund

See your result again → https://geshv1.com/

— Georgi (@geshv1)
```

## Dreamer  (config.js key: `dr`)

Subject:
```
Your full result: Dreamer
```

Body:
```
You're a Dreamer.
Big plans. Every Monday.

YOUR STRENGTH
You think big. You still believe things can change. Most people stopped.

YOUR WEAKNESS
Your motivation runs out by Wednesday.

WHAT PEOPLE USE AGAINST YOU
Hype. Every shortcut gets your attention, because it skips the boring part.

WHAT IT COSTS YOU
Another year of Mondays. The guy you keep planning to become stays a plan.

YOUR POTENTIAL
Vision and belief. Add discipline, and you build what others only talk about.

THE TRUTH
How many Mondays have you started over? Make this the last one.

DO THIS TODAY
Pick one non-negotiable thing. Same time every day, however you feel.

WHERE IT CHANGES
The Code (Part 1 of How to Become Unreadable) gives you five rules for the days motivation is gone. The Blueprint (Part 4) is 12 weeks, 36 workouts and a test on day one and in week twelve, so you have the numbers to prove you showed up.

From Monday to every day → https://payhip.com/b/fPu7S

I wasn't born unreadable either. I walked into a boxing gym because I wanted to believe in myself. Outside, everything felt loud. In the ring, my head went quiet. The book is everything that worked, turned into a 12-week plan for your mind and body.

It's pay what you want. Pay what you think fixing this is worth to you.
Instant PDF on your phone · 14-day refund

See your result again → https://geshv1.com/

— Georgi (@geshv1)
```
