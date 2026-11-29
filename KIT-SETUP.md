# Quiz result email (Kit)

The quiz sends each email address to a Kit form, with one custom field: `guy_type`
(Nice Guy / Overthinker / Hothead / Dreamer). Kit then sends the email below.
Until `KIT_FORM_ID` is filled in in `config.js`, the quiz skips the email step.

## Set-up in Kit (free plan)

1. Sign up at kit.com (free "Newsletter" plan).
2. Create a form (Grow → Landing Pages & Forms → Create → Form). Any design: it isn't shown on the site.
   In the form's settings, turn OFF the incentive / confirmation email, so the result arrives straight away.
   The form ID is the number in the address bar when you edit the form (app.kit.com/forms/1234567/edit).
3. Create a custom field called exactly `guy_type` (on any subscriber's page: add a new field).
4. Create a sequence called "Quiz result" with one email, sent immediately (0 days).
   Paste the subject and body below.
5. Create one visual automation: trigger "Joins a form" (your quiz form) → "Subscribe to sequence: Quiz result". Publish it.
6. Put the form ID in `config.js`: `window.KIT_FORM_ID = "1234567";`

## Subject

```
Your result: {{ subscriber.guy_type | default: "your type" }}
```

## Body

```
{% if subscriber.guy_type == "Nice Guy" %}You're a Nice Guy.

Liked by everyone. Respected by no one.

YOUR STRENGTH
You're loyal and you can feel what people need. People feel safe around you.

YOUR WEAKNESS
You trade respect for approval. You say yes when you mean no.

WHAT PEOPLE USE AGAINST YOU
Guilt. Anyone who knows you hate letting people down can steer you with one sigh.

THE TRUTH
Nice isn't the same as good. A man who can't say no isn't kind. He's easy to control.

DO THIS TODAY
Say no to one small thing today. No excuse, no long explanation.

WHERE THE BOOK FIXES IT
Part 1 of How to Become Unreadable teaches you to be fine alone and stop needing approval. The 12-week body plan gives you proof that you keep promises to yourself, and that's where real confidence comes from.

Fix my frame → https://geshv1.github.io/Unreadable/book.html?type=ng
{% elsif subscriber.guy_type == "Overthinker" %}You're an Overthinker.

Sees every move. Makes none.

YOUR STRENGTH
You notice what others miss: tone, timing, the look on someone's face.

YOUR WEAKNESS
You wait for certainty that never comes, so you never move.

WHAT PEOPLE USE AGAINST YOU
Doubt. One "are you sure?" and you'll talk yourself out of anything.

THE TRUTH
Thinking feels like progress. It isn't. Your mind is your best weapon and your toughest opponent.

DO THIS TODAY
Next time you catch yourself replaying something, do one small thing within 5 seconds.

WHERE THE BOOK FIXES IT
Part 1's 4-step method in How to Become Unreadable turns replaying into deciding. The 12-week body plan gives your mind a scoreboard: three workouts a week, ticked off, no debate.

Fix my overthinking → https://geshv1.github.io/Unreadable/book.html?type=ot
{% elsif subscriber.guy_type == "Hothead" %}You're a Hothead.

Strong. And easy to control.

YOUR STRENGTH
You don't back down and you protect your people. There's real fire in you.

YOUR WEAKNESS
Whoever makes you angry is in control of you.

WHAT PEOPLE USE AGAINST YOU
Provocation. One comment and you do exactly what they wanted you to do.

THE TRUTH
The calmest man in the ring is the most dangerous. Anger makes you predictable, and predictable gets knocked out.

DO THIS TODAY
Next time something gets to you, wait 10 seconds before you answer. Just 10.

WHERE THE BOOK FIXES IT
Part 2 of How to Become Unreadable has rounds on ego, pain and pressure that come straight from the ring and teach you to stay calm when it counts. The 12-week plan puts that fire into training you can see.

Fix my temper → https://geshv1.github.io/Unreadable/book.html?type=hh
{% elsif subscriber.guy_type == "Dreamer" %}You're a Dreamer.

Big plans. Every Monday.

YOUR STRENGTH
You think big and you believe things can change. Most people stopped believing that.

YOUR WEAKNESS
Motivation runs out by Wednesday, and so do you.

WHAT PEOPLE USE AGAINST YOU
Hype. Anyone selling a shortcut gets your attention, because the shortcut skips the boring part.

THE TRUTH
Motivation shows up when it wants and leaves without warning. Discipline isn't for the good days. The good days don't need it.

DO THIS TODAY
Pick one non-negotiable thing. Same time every day, however you feel.

WHERE THE BOOK FIXES IT
Part 3 of How to Become Unreadable is a 12-week plan with 36 workouts to tick off and a test at the start and the end, so you see every week you actually showed up.

Start my 12 weeks → https://geshv1.github.io/Unreadable/book.html?type=dr
{% else %}Thanks for taking the quiz.

See what the book fixes → https://geshv1.github.io/Unreadable/book.html
{% endif %}
How to Become Unreadable · €4.99 · instant PDF · 14-day refund

— Georgi (@geshv1)
```
