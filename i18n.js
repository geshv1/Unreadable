/* Language switcher for every page of the site.
   English is written in the pages themselves. Each other language lives in i18n/<code>.js as
   { id: "translation" }, where id is the position of the English text in EN below.
   Text that has no translation simply stays in English (names, the book title, real quotes).
   Text added later by the page's own scripts (quiz questions, results, messages) is translated
   as it appears, so nothing needs to call this file directly. */
(function(){
  if (window.__i18n) { window.__i18n.boot(); return; }

  var LANGS = [
    ["en", "English", "EN"], ["bg", "Български", "BG"], ["de", "Deutsch", "DE"],
    ["es", "Español", "ES"], ["fr", "Français", "FR"], ["it", "Italiano", "IT"],
    ["pt", "Português", "PT"], ["pl", "Polski", "PL"], ["tr", "Türkçe", "TR"]
  ];
  var CODES = LANGS.map(function(l){ return l[0]; });

  var EN = ["GESHV", "About", "Proof", "Contact", "Welcome", "The calmest person in the room is the hardest to", "read.", "Fighter's psychology for a calm mind and quiet confidence.", "Take the free quiz", "See the book", "Free", "· 2 minutes", "Who are you when", "no one's watching?", "The only person who can really break you is", "you.", "Start quiz", "10 questions · Answers stay on your phone", "Round", "← Back", "Your result is ready", "Where should I", "send it?", "Your type and how to fix it, straight to your inbox.", "Your email", "Send my result", "No spam. Unsubscribe anytime.", "No thanks, just show me", "The idea", "Learned in the ring.", "Used everywhere else.", "Read them", "See it before it works on you.", "Stay calm", "Don't give the reaction they came for.", "Back it up", "A built body keeps the mind steady.", "The book", "12 weeks · Mind · Body", "HOW TO BECOME", "UN", "READ", "ABLE", "Read them. Stay unreadable.", "See it ↓", "Your result is on its way. Check your inbox (and spam, just in case).", "Your result", "· 10 answers", "You're a", "Strength", "Weakness", "Used on you", "Potential", "Where you go from here", "See your path", "A 2-minute read, made for your type", "See what's inside ↓", "Retake the quiz", "A 12-week mind & body program", "For the quiet ones who are done being pushed around.", "Get the book", "Instant PDF · Works on your phone · 14-day refund", "Inside", "· Three parts", "Read them. Stay calm.", "Back it up.", "Mind", "The Mind Game", "How people steer you, and what to say back.", "Pressure", "The Fighter's Mind", "What the ring taught me about fear and ego.", "Body", "The Calisthenics Blueprint", "36 workouts, no gym. Test yourself in week one and week twelve.", "pages", "moves", "workouts", "weeks", "· 2022 to now", "One messy pull‑up. Now clean", "sets.", "Same plan as the book. Drag to compare.", "Now", "One messy rep", "Strict, from a full hang", "Watch 2022", "Watch now", "Look inside", "You write in it.", "not just read.", "Tick the boxes and fill in the lines, right in the PDF.", "The cover", "The playbook", "A rule with a daily drill", "Your 12-week tracker", "Who's behind it", "I wasn't born disciplined.", "I walked into a boxing gym because I wanted to believe in myself. Outside, everything felt loud. Inside the ring, my head went quiet.", "This book is what I learned there.", "Discipline isn't for the good days. The good days don't need it.", "Georgi", "@geshv1", "Your copy", "One book. Twelve weeks.", "One book, mind and body, twelve weeks. Always in your pocket.", "14-day refund.", "Not for you? Message me and I'll refund you.", "58-page interactive PDF", "12 weeks", "day", "refund", "· read people, say no, stay out of their game", "· 10 rounds from the ring", "· 36 workouts, no gym", "Fillable on iPhone, Android and computer", "Get instant access", "Your PDF arrives by email a minute after you pay.", "Good to know", "Before you buy.", "Is it a mindset book or a fitness book?", "Both. Head and body, trained together.", "How do I get it?", "By email, right after you pay. Fill it in with Files on iPhone or Adobe Acrobat Reader (free).", "Is the dark psychology about manipulating people?", "No. It shows you the moves used on you, so you can answer calmly. Defence only.", "Do I need a gym or experience?", "No. A pull-up bar, something to dip on and a floor. Every exercise has an easier version.", "Why this page", "exists.", "I walked into a boxing gym to believe in myself. What I found there was quiet. Outside, everything felt loud. In the ring, my head went still.", "This page is that lesson, shared: fighter's psychology for everyday life. Read people. Stay calm when they push. Build a body that backs you up.", "No hype. No noise. Just what holds up under pressure.", "Take the quiz", "· Oct 2 – Nov 30", "A huge", "thank you.", "9.7M", "views", "1.3M", "likes", "71.9K", "shares", "Two months. None of it happens without you.", "TikTok analytics · @geshv1", "The pull-up", "Shoutout to the guys", "All good bro I've even started a page because of u bro. Your a good man", "A follower · via DM", "Great story, bro. Good luck. You will succeed, it's only a matter of time", "Love your acc bro, cleaning my fyp from crap", "A follower · on TikTok", "Peak 💯", "To everyone who's been here from the start: respect.", "Let's", "talk.", "Collabs, questions or offers. Leave your email and a short message.", "Collab", "Question", "Offer", "Message", "Send", "I read everything. Or DM", "on TikTok.", "© 2026 geshv1", "TikTok @geshv1", "Self-improvement, not medical advice. The quiz is for self-reflection.", "Your message", "2022: one messy rep", "Now: strict, from a full hang", "The Nice Guy", "· Your path", "Kindness with a", "spine.", "You don't have to become colder. Just stop handing your yes to whoever asks for it.", "Your potential", "The man people trust and follow, because his yes means something.", "· What changes", "A friend asks for a favour you really don't want to do.", "You say yes, then resent him for asking.", "12 weeks in", "“I can't this time.” No excuse. Still friends.", "“After everything I've done for you...”", "You fold before the sentence is over.", "You hear the guilt trip for what it is, and decide calmly.", "Stay kind. Stop", "shrinking.", "12 weeks · mind & body · 14-day refund", "Your start:", "· reading people, saying no", "Start my 12 weeks", "One payment · Secure checkout · PDF in your email", "← Your result", "See the whole book", "The Overthinker", "From thinking to", "moving.", "Your mind catches what everyone else misses. It just never hands you the answer.", "The guy who sees the move before it's made, and makes his own first.", "Something someone said today is stuck in your head.", "You replay it until 2am.", "Four steps, one decision, then sleep.", "Someone asks, “Are you sure?”", "You stop, even when you were right.", "You know doubt can be a move too, and you keep going.", "Less replay. More", "moves.", "· from replaying to deciding", "The Hothead", "Fire, under", "control.", "You don't back down. But anyone who knows which button to press can steer you.", "The calmest man in the room, and the one nobody wants to test.", "Someone says, “What, you scared?”", "You bite. Exactly what he wanted.", "You see the bait and let it go past you.", "Someone disrespects you in front of people.", "You go back at him and end up looking like the problem.", "You stay calm, and he's the one who looks small.", "Keep the fire. Lose the", "leash.", "The Dreamer", "From Monday to", "every day.", "You think big and you still believe. What's missing isn't motivation. It's a plan that survives Wednesday.", "The guy who actually builds what everyone else only talks about.", "It's Monday.", "New plan, new you. Again.", "Week 4 of the same plan.", "You see someone your age doing big things.", "You save the video. “That'll be me.”", "You open your tracker and do today's part.", "Make this the last", "Monday.", "The Code", "· five rules for the days motivation is gone", "Someone disrespects you in front of everyone. What do you do?", "Laugh it off. You don't want to make it awkward.", "Say nothing, then replay it for three days.", "Go straight back at him. Nobody talks to you like that.", "Tell yourself one day you'll be so successful it won't matter.", "It's 1am. Phone in your hand. What's going through your head?", "Whether someone's annoyed with you.", "A conversation from today, replayed over and over.", "An argument you're still winning in your head.", "The new life you're starting tomorrow. Again.", "You say yes. You always say yes.", "You think about how to say no until it's too late to say it.", "You tell him straight. Maybe a bit too straight.", "You say “yeah, for sure” and hope he forgets.", "Round 1. You take a clean shot to the face. What happens?", "You ease off. You don't want it to turn into a war.", "You cover up and try to work out what just happened.", "Something snaps. You start swinging.", "Fire for thirty seconds, then you're gassed.", "What do people get wrong about you?", "They think you're fine with everything. You're not.", "They think you're calm. Your head is never quiet.", "They think you're aggressive. You just hate being disrespected.", "They think you're lazy. You've got big plans.", "Someone your age is way more successful than you.", "You're happy for him. Out loud, anyway.", "You compare every detail and wonder where you went wrong.", "It gets to you more than you'd ever admit.", "You save the video and say “that'll be me.”", "Someone important leaves you on read.", "You send another message to check everything's okay.", "You reread the whole chat looking for what you did wrong.", "You act like you don't care. You care.", "You've already moved on to your next big idea.", "What are you most scared people think about you?", "That you're weak.", "That you're not good enough, and they can see it.", "That you can be pushed around.", "That you're all talk.", "Monday. Something important is due Friday. What really happens?", "You help everyone else with theirs first.", "It's on your mind all week, but starting feels impossible.", "You put it off, then do it angry on Thursday night.", "You make a perfect plan on Monday. By Wednesday it's gone.", "One year from now, nothing has changed. What hurts most?", "You spent another year living for everyone else.", "You thought about it all year and never moved.", "You let the same things get to you, again and again.", "You said “this is my year” again.", "Nice Guy.", "Liked by everyone. Respected by no one.", "Loyal. You feel what people need.", "You trade respect for approval.", "Guilt. One sigh and you fold.", "Empathy and loyalty. Add a spine, and you're the man people trust and follow.", "You keep everyone happy. Nobody's asked what you want. Not even you.", "Kindness with a spine.", "You don't have to become colder to be respected. You just have to stop giving your yes away. Here's what changes for the Nice Guy, and where it starts.", "See the Nice Guy's path", "Yes to everyone", "Yes when you mean it", "Folding to guilt", "Seeing the guilt trip", "Approval", "Respect", "Overthinker.", "Sees every move. Makes none.", "You notice what everyone else misses.", "You wait for a certainty that never comes.", "Doubt. One “are you sure?” and you stop.", "Insight and foresight. Add action, and you see the move before anyone makes it.", "You've won every argument in your head. And missed every chance you didn't take.", "From thinking to moving.", "Your mind is your edge. It just needs a way out of the replay. Here's what changes for the Overthinker, and where it starts.", "See the Overthinker's path", "Replaying", "Deciding", "Waiting to be sure", "Moving anyway", "Doubt", "A plan", "Hothead.", "Strong. And easy to control.", "You don't back down. You protect your people.", "Whoever makes you angry controls you.", "Bait. Your reaction is their remote control.", "Courage and drive. Add control, and nobody can rattle you.", "Every time you lose it, someone else wins. And they planned it.", "Fire, under control.", "You don't need less fire. You need to be the one holding it. Here's what changes for the Hothead, and where it starts.", "See the Hothead's path", "Taking the bait", "Seeing it coming", "Reacting", "Choosing", "Anger", "Strength you can measure", "Dreamer.", "Big plans. Every Monday.", "You think big. You still believe.", "Your motivation runs out by Wednesday.", "Flattery and big promises that cost you later.", "Vision and belief. Add discipline, and you build what others only talk about.", "How many Mondays have you started over? Make this the last one.", "From Monday to every day.", "The vision isn't the problem. The restarts are. Here's what changes for the Dreamer, and where it starts.", "See the Dreamer's path", "Starting over", "Picking up where you left off", "Waiting for motivation", "Rules for the bad days", "“That'll be me”", "Proof in numbers", "Final round", "You're an", "Your path →", "Sending", "That email doesn't look right. Check it and try again.", "Couldn't send. Check your connection and try again.", "Sent. I'll get back to you.", "That email doesn't look right.", "Write a short message first.", "The form isn't connected yet. DM", "Couldn't send. Try again, or DM", "Secure checkout", "· Payhip", "Not working? Tap", "at the top right → Open in browser.", "becomes", "Home", "The Book", "Results", "See the book →", "Language", "He who conquers others is strong; he who conquers himself is", "mighty.", "Pay what you want", "Any amount. Same book.", "Suggested: €4.99", "Loading secure checkout…", "Share my result", "I'm a", "I'm an", "What are you?", "Free quiz", "Press and hold the picture to save it, then post it to your story.", "Save picture", "Your card", "What's fixing this worth to you?", "Get your fixes,", "step by step.", "Your full result and what to do about it, free in your inbox.", "Send my fixes", "Your result →", "Give a rating", "How accurate was your result?", "Thanks for rating.", "· Four parts", "Rules", "Five rules I live by, and the stories behind them.", "Both, as one program. Part 1 gives you the rules. Parts 2 and 3 train how you read people and handle pressure. Part 4 trains your body alongside them. It's self-improvement, not therapy.", "What it costs you", "Your time, your plans, your respect. Given away one yes at a time.", "Every chance you replayed instead of took. They don't come back.", "The fights you didn't need. And people who now know exactly which button to press.", "Another year of Mondays. The guy you keep planning to become stays a plan.", "You see the guilt trip coming and say no without explaining yourself. Your yes starts to mean something.", "You stop replaying and start deciding. A clear head, faster moves, and sleep at night.", "You stay calm when they push. The fire stays yours, and nobody can use it against you.", "You show up even when motivation doesn't. And in week 12, you have the numbers to prove it.", "Now you know what you are.", "Knowing doesn't change it.", "I wasn't born unreadable either. Boxing taught me. This is everything that worked.", "Show me how", "There's more", "Go deeper", "· ego, fear and a fighter's composure", "How to use it right", "Best part?", "The Quiz", "Who are you when no one's watching?", "Find your type", "Five rules for the days motivation is gone.", "Spot the moves. Know what to say.", "Fear, ego and composure, from the ring.", "36 workouts. 12 weeks. No gym.", "Paid on Payhip. The PDF comes by email. 14-day refund.", "Pages 7 and 20 are about your type.", "In your own words", "Your second pattern:", "Learn to see what people are doing, keep your calm when they push, and build a body that backs it up.", "Five rules I live by, each with the real story behind it. Read one a day, then sign your own.", "The moves people use to steer you, and the calm words that stop them.", "Fear, ego and composure, from the ring. So you stop giving the reaction they want.", "36 bodyweight workouts. A test on day one and in week twelve. No gym.", "Made to be used,", "Paid on Payhip. 14-day refund.", "Read them.", "Stay calm.", "Conflict", "A joke at your expense. The whole table laughs.", "You laugh with them. Better than making it awkward.", "You smile, say nothing, and replay it on the way home.", "You answer right there. It won't happen twice.", "You let it go. A year from now, it won't matter.", "Criticism", "Your boss or coach calls out your mistake in front of everyone. Part of it is fair.", "You nod, apologise, and let the moment pass.", "You go quiet. Later, you go over every word.", "You push back on the part that wasn't fair. Right there.", "You decide your next move will make them forget this one.", "A request", "A friend asks for a favour. It would cost you your whole weekend.", "You help. They'd do the same for you.", "You say you'll think about it, and weigh it all evening.", "You tell them no, plainly. It's your weekend.", "You say yes. You'll fit your own plans in somehow.", "Round one of a hard session. You get caught by something you didn't see coming.", "You ease off. It doesn't need to become a war.", "You cover up and work out what you missed.", "You go straight back, harder.", "You throw everything into a comeback. Right now.", "Uncertainty", "A big decision, due tomorrow. You don't have all the facts, and you won't get them.", "You ask the people it affects what they'd prefer.", "You keep researching until the very last moment.", "You choose and commit. Waiting won't make it clearer.", "You choose the option that could lead somewhere bigger.", "Responsibility", "You were in charge. It went wrong. Part of it was on you.", "You take all the blame, so nobody else has to.", "You go back over every step to find where it broke.", "You fix it fast and say plainly what went wrong.", "You're already focused on the next attempt.", "Silence", "You message someone who matters to you. Hours pass. Nothing.", "You send another message, just to check everything's okay.", "You reread what you sent, looking for what you got wrong.", "You don't write again. They know where to find you.", "You get lost in something new. They'll reply when they reply.", "Comparison", "Someone your age is years ahead of you in the thing you care about most.", "You congratulate them, and mean most of it.", "You study how they did it, and where your paths split.", "It stings. You use the sting to train harder.", "You save it as proof it can be done. That'll be you.", "Follow-through", "Monday. Something important is due on Friday.", "You plan it carefully. Starting takes a while.", "You leave it, then finish it in one hard push.", "You start strong on Monday, with a big plan.", "A year from now, nothing has changed. What would hurt most?", "Another year spent on everyone's plans but your own.", "Seeing it all so clearly, and still not moving.", "Letting the same things get to you, again and again.", "Starting over again, instead of finishing something.", "You keep things smooth. You notice what people need and give it, often before they ask, and often before you've asked what you need.", "Loyal and considerate. People feel safe around you.", "You can trade respect for approval without noticing.", "You give way to keep the peace, and feel it later.", "Guilt, and your need to be liked.", "Your time, your plans and the respect you're owed, given away one yes at a time.", "Kindness with a spine. People trust your yes, because you can say no.", "Say no once without giving a reason. Then compare what you feared with what actually happened.", "Pages 7, 20 and 23 are about your pattern: what's used on you, and how to say no.", "You look before you move. You weigh every option, read between the lines and replay what happened, sometimes after the moment to act has passed.", "You notice what others miss and think a step ahead.", "You may be waiting for a certainty that rarely comes.", "You go quiet and think harder, while others are already moving.", "Doubt. A confident voice can rewrite what you saw.", "The chances you replayed instead of took.", "Insight with action. You see the move early, and make it in time.", "Give your next decision a deadline. When it comes, choose with what you know. Three seconds, not three days.", "Pages 7, 20 and 24 are about your pattern: what's used on you, and how to think, then move.", "You meet problems head-on. When something feels unfair or disrespectful, you answer fast and in the open.", "You don't back down, and you protect your people.", "Whoever knows how to make you angry can steer you.", "You react first and think it through afterwards.", "Fights you didn't need, and people who learn which button to press.", "Courage with control. Harder to provoke, and the fire stays yours.", "Before you answer, ask: who wins if I react? If it's them, let it pass.", "Pages 7, 20 and 24 are about your pattern: what's used on you, and the three seconds before you react.", "You live a step ahead, in what could be. New plans give you energy. The slow middle is where it tends to fade.", "You think big, and keep believing when others stop.", "Starting can feel like progress, even when nothing gets finished.", "You look for a fresh start instead of fixing what's in front of you.", "Months of new beginnings, while the person you plan to become stays a plan.", "Vision with routine. You build what others only talk about.", "Missed a day? Don't start over. Pick up exactly where you stopped.", "Pages 7, 20 and 36 are about your pattern: what's used on you, and discipline for the days motivation is gone.", "Ten everyday situations.", "Pick what you'd actually do, not what you'd like to do.", "A reflection from your 10 answers, not a diagnosis or a validated test.", "Your type isn't who you are. It's the habit that's been running you.", "Your pattern", "Blind spot", "Under pressure", "The cost", "Try this week", "Observe. Understand. Develop.", "Where the book picks this up", "Observe", "Understand", "Develop", "What it looks like", "Where it can go", "Every strength has a price. Here's yours.", "None of this is fixed. It's a habit, and habits can be trained.", "You'll hear:", "That's one step.", "The book is twelve weeks of them.", "Your next twelve weeks", "Start with your pages", "Then the full program", "I thought you were a real friend.", "Which one are you?", "Your type, and the one thing you want to be different in 12 weeks.", "What they use on your type", "What you'll hear, why it works on you, and your move.", "Saying no", "A real no is short. How to say it, and how to hold it.", "Are you sure? That's not how it happened.", "Think, then move", "Six steps to stay one move ahead. Pause, yes. Then move.", "What, you scared?", "Six steps to stay one move ahead. The first one is your whole game.", "With your talent, this is easy money.", "Discipline", "Discipline isn't for the good days. How to show up on the others.", "From the book:", "Where it comes from", "What they see", "There's something you never said.", "To him. To her. To yourself.", "Say it here. Nobody will read it. Not even me.", "I needed you, and you weren't there.", "I said I was fine. I wasn't.", "I deserved more, and I stayed.", "Write my own…", "Your sentence", "In one sentence…", "Done", "You just said it here.", "The next step is becoming someone who doesn't have to hide it.", "Mind. Fight. Body. A book you work through, not just read.", "Start the work", "How to Become Unreadable, the book", "You said yes when you meant no.", "Everyone left happy.", "Except you.", "You'd rather lose yourself than lose their approval. So you give before anyone asks.", "Someone who always says yes. They know it, and they count on it.", "You're the one who shows up for everyone.", "You notice what people need, often before they ask.", "When it was your turn, you didn't ask.", "And nobody noticed.", "Being there for everyone isn't the same as being seen.", "“Fine” keeps things smooth. You know that better than anyone.", "It saved them an awkward moment.", "It cost you the truth.", "People feel safe around you.", "Do you feel safe around them?", "Leaving would have made things awkward. So you stayed.", "You kept giving, and waited for it to be noticed.", "They got used to it.", "So did you.", "Somewhere, you're still waiting to be asked what you want.", "You wrote it down. Most people never do.", "For someone who keeps the peace, that's not small.", "You give people what they need, often before they ask.", "What you need tends to stay unsaid.", "Until now.", "You knew what to say. You saw the moment.", "Then you talked yourself out of it.", "Later, alone, you said it perfectly. To no one.", "You already doubt yourself. So you wait for a certainty that rarely comes.", "Someone who goes quiet while others move. A confident voice can rewrite what you saw.", "You probably saw it coming before it happened.", "You read the silence. You replayed it.", "You still didn't say it. Not then.", "Now it lives in your head, word for word.", "Seeing everything doesn't stop it from hurting.", "You had the real answer ready. You usually do.", "Then you weighed it, and chose the safe one.", "“Fine” took one second.", "The rest you've been replaying ever since.", "You see what others miss. Who sees you?", "You knew. You went over it again and again.", "Every reason to go. Every reason to stay.", "While you weighed it, the moment passed.", "Not deciding was a decision too.", "Seeing it clearly was the easy part.", "You wrote it. For someone who weighs every word, that's not small.", "You see what others miss, and you replay what happened.", "Most of what you think never leaves your head.", "This one did.", "One comment. That's all it took.", "You answered fast, and you answered loud.", "They wanted exactly that.", "Your pride answers before your brain does. When something feels unfair, you answer fast, in the open.", "Someone strong, and easy to control. Your reaction is their remote control.", "You'd never say it like that. Not out loud.", "You protect your people. You show up.", "So when nobody showed up for you, it probably came out as something else.", "Anger is easier to show than need.", "They saw the fire. Not what was under it.", "You don't back down. You don't show weakness.", "So “fine” was the only answer you allowed yourself.", "Maybe the rest came out later, at the wrong person, over something small.", "They saw someone strong.", "That was the whole point.", "You fight for everyone. You didn't fight for this.", "Not the loud way. The hard way: walking away.", "So you stayed, and the anger had to go somewhere.", "Maybe some of the fights you didn't need were really about this one.", "The one you never had.", "You wrote it down instead of reacting.", "You meet problems head-on, fast and in the open.", "But some things never come out as words.", "They come out as fire.", "This one came out as a sentence.", "Monday, you had a whole new plan.", "By Wednesday, the plan was still there.", "You weren't.", "You love the vision more than the work. New plans give you energy. The slow middle is where it fades.", "Big plans, every Monday. Someone easy to win over with flattery and big promises.", "Looking ahead is easier than looking back.", "New plans. New starts. Somewhere better.", "Somewhere in there was a moment you needed someone.", "You moved on before you felt it.", "Every fresh start took it with you.", "“Fine” is easy when you're already thinking about what's next.", "Next week. Next plan. Next version of you.", "It sounds like hope.", "Sometimes it's a way of not being here.", "The person you plan to become is still waiting for the one you are now.", "You stayed because you could see what it could become.", "You keep believing when others stop.", "That's your strength. It's also what kept you there.", "Big promises cost you later.", "Some of them were your own.", "You wrote it down. It's not a plan. It's not a fresh start.", "It's just true. For you, that's different.", "You live a step ahead, in what could be.", "What's already here tends to wait.", "Today, it got said.", "A 12-week program to read people, stay calm under pressure and build a stronger body.", "Muscles grow against resistance. So does mental toughness.", "Suggested price: €4.99", "You choose.", "Say one thing below to open it", "The four patterns", "Fight", "Read people.", "Stay calm under pressure.", "Get stronger in 12 weeks.", "A book you work through, not just read.", "Nice Guy", "Overthinker", "Hothead", "Dreamer", "You said yes. *You meant no.*", "Everyone went home happy. Except you.", "You'd rather lose yourself than lose their approval.", "Someone who always says yes.", "Your time, your plans, your respect. One yes at a time.", "You show up for everyone. Before they even ask.", "When it was your turn, you *didn't ask.* And nobody noticed.", "“Fine” saved them an awkward moment.", "It *cost you the truth.*", "People feel safe around you. Do you feel safe around them?", "Leaving would've made it awkward. So you stayed.", "You kept giving. They *got used to it.* So did you.", "You're still waiting for someone to ask what you want.", "You wrote it down. *Most people never do.*", "You give people what they need before they ask.", "What you need usually stays unsaid. Until now.", "You had the perfect reply. *Three hours later.*", "*Three hours later.* In the shower.", "You already doubt yourself. So their certainty wins.", "Someone who goes quiet while others move.", "You saw it coming. You *read the silence.*", "You still didn't say it. Now it plays on repeat, word for word.", "Seeing everything doesn't make it hurt less.", "The real answer was ready. You *chose the safe one.*", "“Fine” took one second. You've been replaying the rest ever since.", "Every reason to go. Every reason to stay. *You weighed them all.*", "While you weighed, the moment passed.", "You wrote it. For someone who *weighs every word*, that's not small.", "One comment. *That's all it took.*", "They didn't beat you. They just pressed the button.", "Your pride answers before your brain does.", "Someone strong, and easy to steer.", "Fights you didn't need.", "You protect your people. You always show up.", "When nobody showed up for you, it probably came out as anger. *Anger is easier to show than need.*", "You don't show weakness. So *“fine” was the only answer* you allowed.", "Maybe the rest came out later. At the wrong person, over something small.", "They saw someone strong. That was the whole point.", "You fight for everyone. *You didn't fight for this.*", "The hard fight wasn't loud. It was walking away.", "You wrote it down *instead of reacting.*", "Some things never come out as words. They come out as fire.", "New plan on Monday. *Gone by Wednesday.*", "The plan's still in your notes. You're not.", "You love the vision more than the work.", "Big plans, every Monday.", "Months of new beginnings. The plan stays a plan.", "Looking ahead is easier than *looking back.*", "Somewhere between the new plans, you needed someone. You moved on before you felt it.", "“Fine” is easy when you're already thinking about *what's next.*", "You stayed because you could see *what it could become.*", "You keep believing when others stop. That's your strength. It's also what kept you there.", "Some of the big promises were your own.", "You wrote it down. Not a plan. Not a fresh start. *Just true.*",
"A stronger mind. A calmer you.",
"What the whole book does for you",
"Bonus",
"And a stronger body to go with it: 36 workouts, 12 weeks, no gym.",
"You start by choosing your type. In week 12 you come back and write down what has changed.",
"Stay kind. *Stop being used.*",
"You help everyone, then wonder who would do the same for you. From the first page to the last, this book teaches you to stay good without losing yourself.",
"Remember that nobody is above you.",
"Notice when someone uses your guilt. Say no, and stay calm.",
"Be honest, even when you're afraid to disappoint someone.",
"Trust yourself. *Then move.*",
"You see everything, and still doubt what you saw. From the first page to the last, this book teaches you to calm your mind and act while it still matters.",
"Let go of what you can't change.",
"Trust what you saw. Decide in seconds, not in days.",
"When your head gets loud, breathe, and take only the next step.",
"Stay calm. *Keep your power.*",
"You know how it feels to regret something you said in anger. From the first page to the last, this book teaches you to stay calm, so nobody else decides how you react.",
"Save your energy for what really matters.",
"Notice when someone wants you to snap. Don't give them that.",
"Let go of the need to win every argument.",
"Finish *what you start.*",
"You're not lazy. You're tired of starting over. From the first page to the last, this book teaches you to keep going on the days you don't feel like it.",
"Talk about it less. Do a little of it every day.",
"Don't let compliments and big promises decide for you.",
"Keep the promises you make to yourself.",
"Being liked feels safer than being honest.",
"Someone who's always there, so they stopped noticing.",
"Your time, your plans, and the anger you keep to yourself.",
"You don't trust your own judgement, so you believe whoever sounds sure.",
"Someone who goes quiet while others decide.",
"Chances you thought about until they were gone.",
"Your pride answers before you've had time to think.",
"Someone strong, but easy to provoke.",
"Fights that weren't worth your peace of mind.",
"You love the idea more than the work behind it.",
"Big plans, and new ones every Monday.",
"Months of new starts, and very little finished.",
"Being needed isn't the same as being known.",
"You kept the peace, and paid for it in silence.",
"Understanding it doesn't make it hurt less.",
"Not deciding is a decision too. Time just makes it for you.",
"They saw the fire, but not what it was protecting.",
"They admired your strength, and never asked what was behind it.",
"So you stayed, and the anger had to find another way out.",
"Every new start carried it along with you.",
"Learn to see what people are really doing, stay calm when they push you, and build a body as strong as your mind.",
"How people try to control you, and the calm answers that stop them.",
"Fear, ego and self-control. What the ring taught me about staying calm."
];

  var INDEX = {};
  EN.forEach(function(s, i){ INDEX[s] = i + 1; });
  var PACKS = { en: {} };
  var lang = "en";
  var orig = new WeakMap();      // text node -> its English text
  var mine = new WeakMap();      // text node -> the value this file last wrote (to ignore our own changes)
  var phOrig = new WeakMap();    // input -> English placeholder
  var observer = null;

  function norm(s){ return s.replace(/\s+/g, " ").trim(); }
  function tr(s){
    if (lang === "en") return null;
    var id = INDEX[norm(s)], p = PACKS[lang];
    return (id && p && p[id]) || null;
  }
  window.T = function(s){ return tr(s) || s; };

  function doText(n){
    if (!orig.has(n)) orig.set(n, n.nodeValue);
    var o = orig.get(n), key = norm(o);
    if (!key || !/\p{L}/u.test(key)) return;
    var t = tr(key);
    var v = t ? o.match(/^\s*/)[0] + t + o.match(/\s*$/)[0] : o;
    if (n.nodeValue !== v) { mine.set(n, v); n.nodeValue = v; }
  }
  function skip(el){ return !el || el.closest("script,style,noscript,.lang-sheet,.lang-dd,[data-notr]"); }   // [data-notr]: never translated (e.g. a visitor's own words)
  function walk(root){
    if (root.nodeType === 3) { if (!skip(root.parentElement)) doText(root); return; }
    if (root.nodeType !== 1 || skip(root)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) if (!skip(n.parentElement)) doText(n);
    var els = root.querySelectorAll ? root.querySelectorAll("[placeholder]") : [];
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (!phOrig.has(e)) phOrig.set(e, e.getAttribute("placeholder"));
      e.setAttribute("placeholder", tr(phOrig.get(e)) || phOrig.get(e));
    }
  }

  function watch(){
    if (observer) observer.disconnect();
    observer = new MutationObserver(function(list){
      list.forEach(function(m){
        if (m.type === "characterData") {
          var n = m.target;
          if (mine.get(n) === n.nodeValue) return;           // our own change
          orig.set(n, n.nodeValue);                           // the page wrote new (English) text
          if (!skip(n.parentElement)) doText(n);
        } else {
          m.addedNodes.forEach(function(n){
            if (n.nodeType === 3 && mine.get(n) !== n.nodeValue) orig.set(n, n.nodeValue);
            walk(n);
          });
        }
      });
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  /* fonts: Bulgarian needs Cyrillic letters, which the site's main fonts don't have */
  function fonts(code){
    if (code !== "bg" || document.getElementById("i18n-cyr")) return;
    var l = document.createElement("link");
    l.id = "i18n-cyr"; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Playfair+Display:ital@0;1&family=Inter:wght@400;500;600;700&display=swap&subset=cyrillic";
    document.head.appendChild(l);
  }

  function apply(){
    document.documentElement.setAttribute("lang", lang);
    var bs = document.querySelectorAll(".lang-btn b"); for (var i = 0; i < bs.length; i++) bs[i].textContent = LANGS[CODES.indexOf(lang)][2];
    var dd = document.querySelector(".lang-dd");
    if (dd) {
      var L = LANGS[CODES.indexOf(lang)];
      dd.querySelector(".cur").textContent = L[2];
      var os = dd.querySelectorAll("li button"); for (var j = 0; j < os.length; j++) os[j].setAttribute("aria-selected", os[j].dataset.l === lang ? "true" : "false");
    }
    walk(document.body);
    document.documentElement.classList.remove("i18n-wait");
    if (window.onLangChange) try { window.onLangChange(lang); } catch (e) {}
  }

  /* When a visitor picks a language, everything on screen rises in again,
     the same way the welcome screen does when the site opens. */
  function swapAnim(){
    if (!document.body.animate) return;
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var sel = "main h1, main h2, main h3, main p, main .btn, main .eyebrow, main .kick, main .text, main li, main .card, main .ticket, main .nums, main .clips, main .shot, main .chain, main .parts, main .slim, main .pot, main .nn, main details, main .links, main .after, main .more, main .sign, main .topics, main input, main textarea, .top .nav, footer .wrap";
    var vh = window.innerHeight, list = [], all = document.querySelectorAll(sel);
    for (var i = 0; i < all.length; i++) {
      var el = all[i], r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom < 0 || r.top > vh) continue;          // hidden or off screen
      var nested = false;
      for (var j = 0; j < list.length; j++) if (list[j].contains(el)) { nested = true; break; }
      if (!nested) list.push(el);
    }
    list.slice(0, 24).forEach(function(el, k){
      el.animate(
        [{ opacity: 0, transform: "translateY(14px)", filter: "blur(5px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }],
        { duration: 1000, delay: Math.min(k * 70, 840), easing: "cubic-bezier(.2,.7,.1,1)", fill: "backwards" }
      );
    });
  }

  function load(code, done){
    if (PACKS[code]) return done();
    var s = document.createElement("script");
    s.src = "i18n/" + code + ".js?v=32";
    s.onload = function(){ if (window.I18N_PACK && window.I18N_PACK.lang === code) PACKS[code] = window.I18N_PACK.t; done(); };
    s.onerror = function(){ done(); };
    document.head.appendChild(s);
  }

  function setLang(code, save){
    if (CODES.indexOf(code) < 0) code = "en";
    if (save) { try { localStorage.setItem("gLang", code); } catch (e) {} if (window.track) track("language", { lang: code }); }
    fonts(code);
    load(code, function(){ lang = PACKS[code] ? code : "en"; apply(); if (save) swapAnim(); });
  }

  /* header button + the list of languages */
  var CSS = ''
    + '.i18n-wait body{visibility:hidden}'
    + '.lang-btn{display:inline-flex;align-items:center;gap:5px;background:transparent;border:0;color:var(--soft,#a8a7a4);font:inherit;font-size:12px;font-weight:600;letter-spacing:.1em;padding:8px 0 8px 2px;cursor:pointer;-webkit-tap-highlight-color:transparent}'
    + '.lang-btn:hover{color:var(--ink,#e4e2de)}'
    + '.lang-btn svg{flex:none}'
    + '.lang-sheet{position:fixed;inset:0;z-index:120;background:rgba(0,0,0,.7);display:flex;align-items:flex-end;justify-content:center;animation:lsfade .2s ease}'
    + '.lang-sheet .panel{width:100%;max-width:480px;background:#0b0b0d;border:1px solid #1c1c21;border-bottom:0;border-radius:20px 20px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));animation:lsup .3s cubic-bezier(.2,.7,.1,1)}'
    + '.lang-sheet .hd{display:flex;justify-content:space-between;align-items:center;margin:2px 4px 12px;font-size:11px;font-weight:600;letter-spacing:.3em;text-transform:uppercase;color:#6b6a6e}'
    + '.lang-sheet .x{width:36px;height:36px;border-radius:50%;border:1px solid #2a2a30;background:transparent;color:#e4e2de;font-size:20px;line-height:1;cursor:pointer}'
    + '.lang-sheet ul{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0;padding:0}'
    + '.lang-sheet button.l{width:100%;display:flex;justify-content:space-between;align-items:center;font:inherit;font-family:"Archivo","Inter","Helvetica Neue",Arial,sans-serif;font-size:16px;color:#e4e2de;background:rgba(255,255,255,.02);border:1px solid #1f1f24;border-radius:14px;padding:14px 16px;cursor:pointer;text-align:left}'
    + '.lang-sheet button.l small{font-size:11px;letter-spacing:.14em;color:#6b6a6e}'
    + '.lang-sheet button.l[aria-current]{border-color:#c4323f;box-shadow:0 0 24px -12px rgba(140,19,34,.6)}'
    + '@keyframes lsfade{from{opacity:0}to{opacity:1}}@keyframes lsup{from{transform:translateY(30px)}to{transform:none}}'
    + 'html[lang=bg]{--serif:"Playfair Display","Instrument Serif",Georgia,serif;--body:"Inter","Archivo","Helvetica Neue",Arial,sans-serif}'
    + '.lang-dd{position:absolute;top:16px;left:24px;z-index:6;animation:lsfade 1.2s ease both}'
    + '.lang-dd>button{display:inline-flex;align-items:center;gap:8px;background:rgba(255,255,255,.02);border:1px solid #232328;border-radius:999px;color:#a8a7a4;font:inherit;font-family:"Archivo","Inter","Helvetica Neue",Arial,sans-serif;font-size:12.5px;font-weight:500;letter-spacing:.04em;padding:8px 13px 8px 11px;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:border-color .2s,color .2s}'
    + '.lang-dd>button:hover,.lang-dd.open>button{color:#e4e2de;border-color:#3a3a42}'
    + '.lang-dd .chev{transition:transform .25s}.lang-dd.open .chev{transform:rotate(180deg)}'
    + '.lang-dd ul{list-style:none;position:absolute;top:calc(100% + 8px);left:0;min-width:180px;max-height:min(60vh,360px);overflow-y:auto;-webkit-overflow-scrolling:touch;margin:0;padding:6px;background:#0b0b0d;border:1px solid #1f1f24;border-radius:16px;box-shadow:0 24px 60px -20px rgba(0,0,0,.95);opacity:0;transform:translateY(-6px);pointer-events:none;transition:opacity .2s,transform .25s cubic-bezier(.2,.7,.1,1)}'
    + '.lang-dd.open ul{opacity:1;transform:none;pointer-events:auto}'
    + '.lang-dd li button{width:100%;display:flex;justify-content:space-between;align-items:center;gap:16px;background:transparent;border:0;border-radius:10px;color:#cfcdc9;font:inherit;font-family:"Archivo","Inter","Helvetica Neue",Arial,sans-serif;font-size:15px;text-align:left;padding:11px 12px;cursor:pointer}'
    + '.lang-dd li button small{font-size:10.5px;letter-spacing:.14em;color:#6b6a6e}'
    + '.lang-dd li button:hover{background:rgba(255,255,255,.04)}'
    + '.lang-dd li button[aria-selected=true]{color:#fff;background:rgba(196,50,63,.12)}'
    + '.lang-dd li button[aria-selected=true] small{color:#c4323f}'
    + '@media (max-width:380px){.lang-dd{left:16px}}'
    /* in the top bar: right of the logo row on phones, after the menu on wide screens */
    + '.top .wrap{position:relative}'
    + '.top .lang-dd{position:relative;top:auto;left:auto;order:3;margin-left:28px;animation:none}'
    + '.top .lang-dd>button{padding:6px 10px 6px 9px;gap:6px;font-size:11.5px;font-weight:600;letter-spacing:.12em}'
    + '.top .lang-dd ul{left:auto;right:0}'
    + '@media (max-width:520px){.top .lang-dd{position:absolute;top:7px;right:14px;margin:0}}'
    + 'footer .lang-btn{padding:0;font-size:13px;font-weight:500;letter-spacing:.04em;color:var(--muted,#6b6a6e)}'
    + '.top .nav a{white-space:nowrap}'
    + 'html:not([lang=en]) .top .nav{gap:14px;letter-spacing:.08em}'
    + 'html:not([lang=en]) .btn{letter-spacing:.14em}'
    + 'html:not([lang=en]) .top .logo{letter-spacing:.26em}'
    + '@media (max-width:420px){html:not([lang=en]) .top .nav{gap:6px;font-size:11px;letter-spacing:.04em}html:not([lang=en]) .top .nav .pill,html:not([lang=en]) .top .nav .pill2{padding:7px 11px}html:not([lang=en]) .top .logo{letter-spacing:.22em}}'
    + '';

  function button(){
    var hello = document.querySelector(".top .wrap");   // the top bar, next to the GESHV1 logo
    if (hello && !hello.querySelector(".lang-dd")) {
      var dd = document.createElement("div");
      dd.className = "lang-dd";
      dd.innerHTML = '<button type="button" aria-haspopup="listbox" aria-expanded="false" aria-label="Language">'
        + '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>'
        + '<span class="cur">' + LANGS[CODES.indexOf(lang)][2] + '</span>'
        + '<svg class="chev" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 3.5 5 7l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
        + '<ul role="listbox" aria-label="Language">' + LANGS.map(function(l){
            return '<li><button type="button" role="option" data-l="' + l[0] + '" aria-selected="' + (l[0] === lang) + '"><span>' + l[1] + '</span><small>' + l[2] + '</small></button></li>';
          }).join("") + '</ul>';
      var toggle = dd.querySelector("button");
      var list = dd.querySelector("ul");
      var setOpen = function(o){
        if (o) {   // fit the list inside the welcome area; it scrolls if there isn't room for all nine
          var room = window.innerHeight - toggle.getBoundingClientRect().bottom - 20;
          list.style.maxHeight = Math.max(160, Math.min(room, 420)) + "px";
        }
        dd.classList.toggle("open", o); toggle.setAttribute("aria-expanded", o ? "true" : "false");
      };
      toggle.addEventListener("click", function(e){ e.stopPropagation(); setOpen(!dd.classList.contains("open")); });
      dd.querySelector("ul").addEventListener("click", function(e){
        var t = e.target.closest("button[data-l]"); if (!t) return;
        setOpen(false); if (t.dataset.l !== lang) setLang(t.dataset.l, true);
      });
      document.addEventListener("click", function(e){ if (!dd.contains(e.target)) setOpen(false); });
      document.addEventListener("keydown", function(e){ if (e.key === "Escape") setOpen(false); });
      hello.appendChild(dd);
    }
    var foot = document.querySelector("footer .wrap");
    if (foot && !foot.querySelector(".lang-btn")) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "lang-btn"; b.setAttribute("aria-label", "Language");
      b.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg><span>Language</span> · <b>' + LANGS[CODES.indexOf(lang)][2] + '</b>';
      b.addEventListener("click", sheet);
      foot.appendChild(b);
    }
  }

  function sheet(){
    if (document.querySelector(".lang-sheet")) return;
    var s = document.createElement("div");
    s.className = "lang-sheet"; s.setAttribute("role", "dialog"); s.setAttribute("aria-modal", "true"); s.setAttribute("aria-label", "Language");
    var items = LANGS.map(function(l){
      return '<li><button type="button" class="l" data-l="' + l[0] + '"' + (l[0] === lang ? ' aria-current="true"' : '') + '><span>' + l[1] + '</span><small>' + l[2] + '</small></button></li>';
    }).join("");
    s.innerHTML = '<div class="panel"><div class="hd"><span>Language</span><button type="button" class="x" aria-label="Close">×</button></div><ul>' + items + '</ul></div>';
    var close = function(){ s.remove(); document.removeEventListener("keydown", esc); };
    var esc = function(e){ if (e.key === "Escape") close(); };
    s.addEventListener("click", function(e){
      var t = e.target.closest("button");
      if (e.target === s || (t && t.classList.contains("x"))) return close();
      if (t && t.dataset.l) { close(); setLang(t.dataset.l, true); }
    });
    document.addEventListener("keydown", esc);
    document.body.appendChild(s);
    var cur = s.querySelector("[aria-current]") || s.querySelector("button.l"); cur.focus({ preventScroll: true });
  }

  function chosen(){
    var q = null;
    try { q = new URLSearchParams(location.search).get("lang"); } catch (e) {}
    if (q && CODES.indexOf(q) >= 0) { try { localStorage.setItem("gLang", q); } catch (e) {} return q; }
    try { return localStorage.getItem("gLang") || "en"; } catch (e) { return "en"; }
  }

  function boot(){
    var code = chosen();
    if (!document.getElementById("i18n-css")) {
      var st = document.createElement("style"); st.id = "i18n-css"; st.textContent = CSS; document.head.appendChild(st);
    }
    if (code !== "en") { document.documentElement.classList.add("i18n-wait"); setTimeout(function(){ document.documentElement.classList.remove("i18n-wait"); }, 2500); }
    fonts(code);
    var ready = function(){ button(); watch(); setLang(code, false); };
    if (document.body && document.readyState !== "loading") ready();
    else document.addEventListener("DOMContentLoaded", ready);
  }

  window.__i18n = { boot: boot, set: setLang };
  boot();
})();
