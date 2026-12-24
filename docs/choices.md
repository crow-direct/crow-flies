# Downhill: an offer at every fork

You are the crow, and the prices come to you. The land runs downhill and parts in three, again and again. An offer hangs over the left way and one over the right way. Fly into an offer to take it. Straight on means no. Flying costs money every second. When the money is gone, you land.

The rules are in `web/glide/offers.js`, the tool that plays them is `tools/fly-offers.js`, its numbers are in `docs/habits.txt`.

## The rules on one page

- You start with 40. Flying costs 1 a second. After every 36 seconds the sky changes, and flying costs 1 a second more. The sky goes by the clock, and not by what you do.
- An offer is a price and a message. The first stop picks the message up, the last one drops it into a yellow box, and a longer job has rings in between: two to six stops in all. Reach them all and the price is yours. Miss one and the message is lost.
- Every sign shows the price and the seconds. Of the two offers, the longer one always pays at least a quarter more. Per second, sometimes one pays more and sometimes the other.
- The price on the sign is the price you get.
- Offers get better with every job you take. A no makes the next two 35% better, at most twice in a row, but it does not move you on to better jobs. The sign over the middle way says so before you choose.
- From fork 4 on, some offers have things in the way. A hit costs as much as five seconds. Those offers pay 11% more for each thing.
- Stops get smaller: 8 metres at first, 3.2 at the end.
- Small things on the way pay a little: a nut, a trick through a stop, a close pass, a roll together with another crow.
- The two offers after this fork are always on the screen.

What you earn is your score **and** the money you fly on. That one rule makes the rest interesting.

## What an offer is worth when money is fuel

Write `p` for the price, `q` for my chance to deliver, `T` for the seconds it takes and `c` for what a second costs. Let one second of flying that I still own be worth `m` points to me, whenever I spend it.

**Theorem.** If this offer does not end the flight, taking it changes my expected final score by

`W = q p (1 + m / c) - m T`

*Proof.* With chance `q` the price arrives. It adds `p` to the score at once, and it buys `p / c` more seconds, each worth `m`. The way takes `T` seconds that I owned, each worth `m`, whether I deliver or not. Add the three.

Two ends of the same rule.

- **Nothing comes after this** (`m = 0`): take the largest `q p`, however long it takes.
- **A second is worth much more than it costs** (`m / c` large): divide by `m`, and what counts is `q p / c - T`. That is the number of seconds I own afterwards, less the number I own now.

So the rule for nearly the whole flight fits in a line: **take the offer that leaves you with the most time.**

Is it any good? 4,000 flights for each number, middle one of all scores:

| Habit | Steady hand | Ordinary hand | Shaky hand |
|---|---|---|---|
| The short one | 781 | 326 | 62 |
| The long one, which is also the higher price | 760 | 374 | 49 |
| Most money per second | 842 | 390 | 52 |
| Most money per second, times my chance | 864 | 422 | 66 |
| **Most time left** | **886** | **426** | **68** |
| Looks at the next two offers as well | 1073 | 428 | 66 |

## Why it is not the rule for berries

There is an old and famous answer to a question that sounds the same. An animal looks for food, finds something, and has to choose: eat it, or look on. The answer is to go by food per second (Charnov 1976, and the book by Stephens and Krebs). Here that rule is good, but for a steady hand "most time left" earns a little more.

We think the reason is what runs out. The animal has a day, and a short meal leaves time for the next one. In the first version of this game the cost went up with the number of **forks**, so what ran out was forks, and each of them had to be used for as much as it could give. "Most time left" then earned 5% more than the old rule. We wrote here that a cost that rises with the clock should bring the old rule back, and that we had not tested it.

Now we have, because the game needed that change for another reason. The lead went from 5% to less than 3% for a steady hand, and to 1% for an ordinary one, which is less than the tool can tell apart. So the guess was half right. What is left of the lead we cannot prove. It may come from the end of the flight, where the money has to last until the box, and there the time a job takes counts twice.

## Every flight ends

A game about money that pays you for playing well has a hole if somebody can play for ever.

**Theorem.** Let the price of an offer have an upper limit `P`. Let everything small on the way be worth less than the flying time it lies on, by at least a share `s > 0` of it, at any speed. If the cost of a second grows without limit, every flight ends after a finite number of forks.

*Proof.* A fork takes at least `T` seconds, with `T > 0` because the speed has a limit. So the clock runs on without limit too, and with it the cost `c(n)` of a second at fork `n`. There the money changes by at most `P - s T c(n)`. Because `c(n)` grows without limit, there is a fork from which on this is less than -1. From there the money falls by more than 1 at each fork, and what was left was finite.

We only found out that our own rules broke the second condition when we wrote the proof. At first a nut or a trick paid as much as a whole second of flying costs. With a trick through each of five stops, two or three nuts and three close passes, that is twelve seconds of money on a way that takes ten at full speed. A very good player would never have had to land. Now small things pay half, and `test/offers.test.js` checks the condition for every kind of way and for the highest speed there is.

## The fork where you fall off

Every flight ends, but where? Take the offer that pays best for its time at each fork, count what a second in the air brings on average, and put next to it what a second costs just then. In brackets: how many of a hundred flights are still up.

| Forks | Steady hand | Ordinary hand | Shaky hand |
|---|---|---|---|
| 1 to 3 | 2.3 for 1.0 (100) | 2.2 for 1.0 (100) | 1.4 for 1.0 (100) |
| 4 to 6 | 3.3 for 2.2 (100) | 2.9 for 2.2 (99) | **0.8 for 1.8** (92) |
| 7 to 9 | 4.0 for 3.4 (99) | **3.1 for 3.2** (94) | 0.2 for 2.3 (41) |
| 10 to 12 | **4.4 for 4.4** (95) | 2.7 for 4.0 (83) | 0.0 for 3.0 (2) |
| 13 to 15 | 4.6 for 5.4 (86) | 1.8 for 4.8 (62) | none |
| 16 to 18 | 4.7 for 6.3 (67) | 1.4 for 5.3 (26) | none |
| 19 to 21 | 5.0 for 7.2 (40) | 1.5 for 5.9 (4) | none |

Before the bold number you save up. After it you live on what you saved. We call it the **falling-off fork**, and it says more about how hard a game is than any setting of its parts. Nobody has to choose "easy" or "hard" at the start. The same land carries everybody through the first forks, and lets each go at their own place: a shaky hand after about a minute, an ordinary one after two and a half, a steady one after four.

## When to say no

A no costs the flight to the next fork, about five seconds of money. It brings 35% on the next two offers. So say no when both offers on the table are bad, when you have some fifteen seconds in hand, and early in the flight, when five seconds are cheap.

- Players who look at the next two offers say no at 24% of the forks with a steady hand, and at 22% with a shaky one.
- Whoever refuses everything lands after 43 seconds with 8.
- An ordinary hand that refuses whenever the next offer is better earns *less* than one that never refuses (357 against 422). A no is worth it when the next offers are good, and that can be read on the screen. It is not worth it as a habit. For a steady hand that was not true at first.

## What it is worth to see what comes

The box with the next two offers comes from the game of falling blocks. Together with the right to say no it is worth 21% to a steady hand (1073 against 886). To an ordinary one it is worth nothing that we can measure (428 against 426). Seeing further only helps somebody who can deliver on what they see. The box still earns its place for everybody: it is the reason to look up from the ring in front of you.

## Let the numbers grow

To make a flight end, one side has to win: the cost goes up, or the prices go down. On paper it is the same. We first let the prices go down. Late in a good flight, players who had flown well got offers of "+2". It felt like a punishment, and nobody could tell a good offer from a bad one, because all of them were small.

Now the cost goes up, and the prices go up as well, only more slowly. Late offers read "+89" and "+133", and the danger is just as great. **If something has to win against the player, let it be a growing cost and not a shrinking prize.** It also gives each new price of flying a face: a new sky.

## One hand, one button

- You point, and the crow flies there. That is all for the first half minute.
- After the first money, one line tells you that there is a button. Point up and it is a loop, down and it is a dive, else it is a roll.
- The other crows copy you, one after the other. We built that for the look of it, and it turned out to be the thing we did again and again for no reason at all.
- When you have been alone for a while, a strange crow comes up beside you and rolls. "Roll with it." If you do, it stays.
- Every job you finish brings one more crow. Nobody counts them for you.

A trick never costs anything and never has to be done. We looked for a way to make tricks a risk and took it out again. Flying should have one part that is not a deal.

## A deal is something you carry

The first version had rings with numbers. "Reach all 3 stops and 28 is yours." Two testers who had never seen it, both of them language-model agents, understood the money at once and the rings much later. One guessed that the circles meant the length of the trip.

Then came the idea that fixed it: when the crow takes a deal, the first thing it does is **pick up a message**, and the last thing it does is **drop it off**. The message is the contract, made into a thing. Now nothing has to be explained:

- An envelope hangs on a hook in the first ring. You see it, and you see it go into the claws.
- The crow carries it. As long as it does, a deal is open.
- A yellow box stands behind the last ring. The letter falls in, and the price goes up on the screen.
- Miss a ring, and the letter flutters down. That is what a lost job looks like.

So the smallest job has two stops, never one. The signs on an offer are the same three things in the same order: envelope, rings, box.

**The idiom: give the contract a body.** If people have to keep a promise in mind, let them carry it, see it and lose it.

## No offer may be better in every way

Both first players wrote the same sentence: the choices are mostly arithmetic. They were right. The game showed "+19 for one ring" next to "+14 for three". That is not a choice. It is a test of whether you can read.

Say that one offer **beats** another if it pays at least as much, takes no longer and is no harder. A fork where one offer beats the other can be left out of the game, and nobody who plays well would notice. So we throw the dice again until neither beats the other: the long one pays at least a quarter more, and per second it pays between 0.9 and 1.5 times what the short one pays, and a bit more if something is in the way. (These are the numbers of today. In the table below it was 0.78 to 1.36.)

What is left to weigh is what a number on a sign cannot say: am I good enough to finish the long one, will the money last until the box, and do I want to be free when the next offers come?

| Habit, steady hand | Before | After |
|---|---|---|
| The higher price | 706 | 643 |
| Looks at the next two offers | 1282 | 1178 |
| So thinking is worth | 82% more | 83% more |

The game did not become easier or harder to think about. It only stopped asking questions with an obvious answer. Or so we thought.

## The land plays the music

There is no recording. The page works out every sound while you fly. A small composer knows one song, and the flight decides how it is played.

- **What goes by is a note.** A house or a tree beside the way becomes a pitch: the higher, the higher. It may only sound in a few places of a two-bar rhythm. So a row of houses is a phrase, and a gap is a rest.
- **Where you are picks the players.** The park has a felt piano and a cello. The street has a soft kick, a brushed snare and a round bass. The field has strings and a flute, and no drums.
- **Every sky has its own key.** Six skies, six keys, and neighbours share most of their notes.
- **A job is a phrase.** Before a fork the harmony hangs on an open chord. A deal brings it home. Every stop is a note of the tune, and the drop-off is its last one. So a finished job sounds finished, whatever its length.

Measured on one whole flight: all 4,251 notes were in the key of their moment, and the loudness is -18 LUFS, between a podcast and speech on television. What we cannot measure is whether it is beautiful. Nobody had listened to it when this was written.

## Tilt instead of touch

A finger covers the thing it steers. On a phone the crow follows the phone: lean it left, and the crow leans left. Four things made it work on paper.

- **Everybody holds a phone in another way.** The way you hold it at take-off is the middle. It is taken again after every pause and when the screen turns.
- **No corner to get stuck in.** If you lean further than the crow can follow, the middle comes along.
- **A shake is a trick.** One in nine tenths of a second at most, so that a bus ride is not a circus.
- **It has to be asked for during a tap.** Some phones tell a page how they are held only if it asks while you press something. So the game asks when you press Fly. Say no, and you steer with a finger.

This was tested with made-up signals. No real phone has flown it yet.

## Who is out today

A flight feels like a journey when the ground has a life of its own. So we looked up what people really do there. On the Tempelhof field that is kite landboarding, with a part of the runway kept for it, windskating, giant chess on Sundays, gardens made of old boards, and larks that breed where nobody may walk. In Hasenheide it is slacklining, table tennis, an open-air cinema, a hill of rubble for sledges, and since June 2026 a temple with a painted tower. The May fair is not in the game, because it left the park after 2022.

The sky decides who is out: runners in the mist, umbrellas in the rain, people with a blanket at sunset, sledges in the snow.


## What we got wrong

- **The land lied.** The ways that were not taken left their houses standing in the next street. Now they sink into the ground behind the last thing you can see.
- **People who walked for ever.** Everybody on foot kept walking in a straight line from the moment they were put down. After a minute some stood in a hill up to the neck and some in a wall. Now each is on its way to its place and gets there just when the crow passes.
- **The fine ground stayed behind.** The ground is drawn finely near the middle and roughly far out, and it was the middle of the *world*. After ten forks to the right the crow flew over the rough part, and the grass was under the ground. Now the fine part lies along the way you fly.
- **A choice after the end.** When the money ran out just before a fork, the landing crow still "chose", and the flight's list of choices had one no too many. A test that adds up the whole flight again found it.
- **A tool that was too kind.** Our own flight counter let a crow without money pick up one more nut and fly on. One player who refused everything lived for 280 seconds. We did not believe it, and we were right.
- **We wrote the price in one place and the rule in another.** Offers lost 1.2% of their worth each second, so that nobody would circle and wait. But nobody can wait in this game: the crow always flies on. The rule cured a sickness the game could not catch, and it made every number on the screen a little wrong.

## A long job needs a price of its own

"The bigger number is nearly always right", wrote two players in a row, after we had made sure that no offer beats the other. Our own table said the opposite: short offers and long ones earned about the same. Both were right. A helper steered for the testers and never missed. For a hand that never misses, a long job has no risk. And it had no other price either: the cost of flying went up with the number of forks, so a job with five stops used up one fork, just like a job with two.

So the sky goes by the clock now. A long job keeps you in the air while flying gets dearer, and two short ones in the same time bring you two forks further, where offers are better. Two rules, each on its own axis: **the cost goes by the clock, the pay goes by the forks.** The choice between long and short is the choice between the two. Today the pay goes by the jobs you take, which is the same thing for whoever never says no.

The very same offers under both rules, the middle one of 4,000 flights, with the raise of that time:

| Habit | Steady, by forks | Steady, by the clock | Ordinary, by forks | Ordinary, by the clock |
|---|---|---|---|---|
| The short one | 512 | 742 | 296 | 322 |
| The long one, the bigger number | 1105 | 757 | 451 | 370 |
| Most time left | 1112 | 866 | 468 | 422 |
| Looks at the next two offers | 1299 | 1323 | 465 | 449 |

With a cost by forks, whoever always takes the bigger number gets 85% of the best score with a steady hand, and 97% with an ordinary one. There was nothing to think about. By the clock it is 57% and 82%, and with a steady hand always taking the smaller number is as good.

**Theorem.** Let `C(t)` be what `t` seconds in the air cost, by the clock. A flight that hits nothing and lands at the second `t` because the money is gone has earned exactly `C(t) - 40`.

*Proof.* Money only comes in as earnings and only goes out as flying time. It began at 40 and it ended at 0. So `40 + earned = C(t)`.

It is one line, and it says something we had not seen: in this game the score **is** the time in the air. Two players who land at the same second have the same score, whatever they carried. Because the cost grows, `C(t)` is close to `t / 2 + t * t / 72`, so whoever stays up twice as long earns about four times as much. That is why a second flight feels so much better than the first. With a cost that goes by forks none of this is true. `test/offers.test.js` checks it on whole flights, and with hits it checks that the difference is what the hits cost.

**The lesson for tests.** A helper that plays perfectly takes one kind of risk out of the game, and the testers can only judge what is left. That is not a fault of the test. It showed that the choice hung on one thread.

## A no needs a price too

The next tester found the hole in their second flight. It was an agent again, with a helper that steers without a mistake. First flight: 1806, with about 8 times no. Second flight: 3968, with about 33. "If NEXT shows a big number, saying no is nearly automatic", they wrote, and: "I have found the recipe." A recipe is the end of a game about choices.

Our table had not shown it. It had two habits that say no, and both were careful ones. Nobody had asked what happens to a player who says no **whenever the next number is bigger**, which is the simplest way to use the box. We added that one. Middle score, and in brackets how often it says no:

| Rule | Never no | No if the next is better | Looks at the next two |
|---|---|---|---|
| Raise 40%, pay by forks passed. Perfect hand. | 1455 | **3705** (47%) | 3112 |
| Raise 20%, pay by forks passed. Perfect hand. | 1453 | 2640 | |
| Raise 40%, pay by jobs taken. Perfect hand. | 1455 | 2641 (47%) | 2497 |
| Raise 35%, pay by jobs taken. Perfect hand. | 1453 | 2330 (45%) | 2220 |
| The same. Steady hand. | 842 | 985 (42%) | 1012 |
| The same. Ordinary hand. | 418 | 353 (34%) | 420 |

The second row is the surprise. Half the raise takes away little, so the raise was not the reason. The reason was hidden in a sentence that looked harmless: *offers get better from fork to fork.* A no passes a fork in five seconds, and a job takes nine or more. So whoever refused was rewarded twice: once by the raise that is written on the sign, and once by a climb to better offers that is written nowhere.

Now the pay goes by the jobs you **take**. A no lifts the next two offers and nothing else. For whoever never refuses not a single price changed. Blind refusing is now no better than thinking for a steady hand, and worse than never refusing for an ordinary one. A no still pays for whoever flies perfectly, and should: they can afford the risk.

**The rule for rules.** When a choice is too strong, do not start by making its prize smaller. First list everything the choice does. One of those things is usually not on the sign.

**The rule for tests.** A table of habits only shows the holes you thought of. Put in the lazy ones: always the bigger number, always no when the next is bigger. If a lazy habit wins, there is no game. Both are now in `tools/fly-offers.js`, and `test/offers.test.js` fails if one of them wins by much.

What else this tester told us:

| What they said | What we did |
|---|---|
| "NEXT says 53, then the sign says 74." | It had not counted the raise of the no they were about to say. Now NEXT shows the price for the way you are on, and lights up when a no lifts it. |
| "How long does a no take?" | The seconds stand on that sign too. |
| "A hit costs 10" was true once. Later it cost 65, and nobody said so. It ended the flight. | "A hit costs as much as 5 seconds." That stays true. |
| After the third time nobody says any more that flying got dearer. | It is said every time. |
| Huge brown balls are in the way. | They were the nuts. Now they are golden, with a dark cap like an acorn, and they shrink as they pass the eye. |
| "The bar under the money: no idea." | Gone. It showed what the number above it says. |
| A tree swallows the crow, a trunk goes across the whole picture. | A tree between the eye and the crow sinks away. |
| The big "+83" hides the next two offers. | It stands lower. |
| The page of the deal: "coins", "in one split", "both sides signed". | "139 to you", "in one payment", "your agent and the other one signed". It also says that flying costs are not on this page. |

**The light that lied.** While we checked the new NEXT box we saw a sign light up that the crow was not flying to. The page lit the sign the crow was *nearest* to, and where the ways begin to part they are only a metre or two from each other. We measured it: a third of a second before the choice the wrong sign was lit at one fork in five. (244 choices, flown with the real code by our three made-up hands.) No tester reported it, and they had little chance to: a helper steered for them, and a wrong light cost them nothing. Somebody who steers for themselves could easily take it for their own mistake. Now the sign goes by where the crow is heading, and it is wrong once in a hundred. **What the page says about where you are going has to be measured too.** A test does it now.
