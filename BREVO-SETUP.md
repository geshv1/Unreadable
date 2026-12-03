# Quiz result email (Brevo, free plan)

The quiz result page blurs most of the result until he enters his email. The email and his type
(`GUY_TYPE`: Nice Guy / Overthinker / Hothead / Dreamer) go to a Brevo form. Brevo adds him to the
list "Quiz", and an automation sends him the email below straight away.
Until `BREVO_FORM_URL` is filled in in `config.js`, the result shows in full and the email box stays hidden.

Free plan: 300 emails a day, automations for up to 2,000 contacts, "Sent with Brevo" logo in the email.

## Set-up in Brevo

1. Sign up at brevo.com (Free plan) and finish the account check.
2. Senders & domains: add geshv1.com as a domain and paste the records Brevo shows into Porkbun → DNS.
   Then add a sender like georgi@geshv1.com (Porkbun's free email forwarding can send replies to your Gmail).
   This keeps the email out of spam.
3. Contacts → Settings → Contact attributes → add `GUY_TYPE`, type Text.
4. Contacts → Lists → create a list called `Quiz`.
5. Contacts → Forms → create a subscription form called `Quiz result`.
   - Fields: keep Email, add the `GUY_TYPE` attribute (any label, it isn't shown on the site).
   - Turn reCAPTCHA OFF.
   - List: `Quiz`.
   - Confirmation: simple confirmation (no double opt-in), so the result arrives straight away.
   - Publish, then Share → copy the link (https://xxxx.sibforms.com/serve/...).
6. Automations → create → trigger "Contact added to list" → `Quiz` → action "Send an email" with the
   subject and body below → activate.
7. Put the link in `config.js`: `window.BREVO_FORM_URL = "https://xxxx.sibforms.com/serve/...";`
8. Test: take the quiz on your phone, enter your own email, check the inbox (and spam).

## Subject

```
Your full result: {{ contact.GUY_TYPE }}
```

## Body (paste into one text block)

```
{% if contact.GUY_TYPE == "Nice Guy" %}You're a Nice Guy.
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
{% endif %}{% if contact.GUY_TYPE == "Overthinker" %}You're an Overthinker.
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
{% endif %}{% if contact.GUY_TYPE == "Hothead" %}You're a Hothead.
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
{% endif %}{% if contact.GUY_TYPE == "Dreamer" %}You're a Dreamer.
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
{% endif %}
I wasn't born unreadable either. I walked into a boxing gym because I wanted to believe in myself. Outside, everything felt loud. In the ring, my head went quiet. The book is everything that worked, turned into a 12-week plan for your mind and body.

It's pay what you want. Pay what you think fixing this is worth to you.
Instant PDF on your phone · 14-day refund

See your result again → https://geshv1.com/

— Georgi (@geshv1)
```
