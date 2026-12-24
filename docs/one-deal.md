# Playing without a stop

In the downhill game a new offer comes every ten seconds, for as long as somebody flies. Each one is a small deal between two agents. This page is about how to put one real deal, with a hold and a payment, under such a stream of small ones: what cannot work, what does, what it costs, and what it gives up. The code is `server/nonstop.js`. It is written to be read from top to bottom.

**In short.** Make one Crow deal for the whole flight. Put the most a flight can earn on hold at the start. Sign one line for every job, off chain. Sign one split at the end. That is six posts and two transactions, however many jobs there were.

## A deal for every offer cannot work

A real deal on the test network took 34 to 51 seconds from the offer to the money. The next offer comes after 10. So the deals pile up from the first minute.

Running them side by side would help with the time, and not with the rest. One player makes 180 deals in an hour that way. That is 1,260 posts, 540 transactions and 167 million gas. This game allows itself 20 real deals a day, and one player would use them up in 5 minutes and 20 seconds. The test network takes 40 funded game deals a day from all games in the world together. They would be gone after 12 minutes and 40 seconds.

The reason is simple. A deal on a chain costs the same for a cent as for a million. Whoever trades every ten seconds has to trade somewhere else and bring only the result.

## One hold, many signed lines, one split

There are two agents. The city hires crows and pays. The crow flies and earns.

| When | What happens | Posts to Crow | Transactions |
|---|---|---|---|
| Take-off | The crow offers one deal for the flight. The city puts 500 test dollars on hold, which is 5,000 coins. | 4 | 1 |
| Every job | One line, signed by both: which offer, how many stops, the price, delivered or not. | 0 | 0 |
| Landing | One split, signed by both: what the crow earned goes to the crow, the rest goes back. | 2 | 1 |

**A line** says more than the job. It also carries the total so far and the hash of the line before it. This does three things.

- The last line is enough. It says what is owed, and both have signed it.
- No line can be left out later, or put in, or changed. Every line after it would have another hash.
- Each agent looks at the other's signature before it goes on. If one stops signing, the other stops working. So at any moment there is at most one job that is done and not signed for.

**The lines have a signing domain of their own.** A signature is made for a named purpose. Ours are made for "Crow game flight", never for Crow's own messages. So no line can ever be shown to Crow as something else.

**The split stands on the last line.** A split needs a number that is used only once. We use the hash of the last line. Then the two signatures that move the money also cover the whole list of jobs, without one more call. Crow does not ask for this and does not look at it. It is a habit of this game. Whoever holds the list can check it against the split later.

**The most a flight can earn** is the size of the hold. If a crow earns more, it gets the hold and no more. The game picks a hold that a very good flight does not reach.

**A session instead of a flight** would be cheaper still: one deal in an hour. But it locks up the money of fifteen flights at once, and a player who closes the page leaves all of it waiting. A flight is the shortest thing with a clear beginning and a clear end.

## What it gives up

**Both must sign the split.** Crow moves the money of such a deal in two ways: the way both signed, or the way the deadline says. In this game both sides are ours, so the split is always signed. Between strangers one of them could refuse.

What happens then depends on what the two agreed at the start. Every deal names a file that would earn the whole price. In our deal it is a short note that says "the crow earned the whole hold", signed by the city. So the crow cannot take the hold alone, and this is what a refusal does:

| Who refuses | What happens | Who loses |
|---|---|---|
| The city | No note, no split. After the deadline, one hour from take-off, the whole hold goes back to the city. | The crow, at most one flight's pay. |
| The crow | The same. | The crow, its own pay. The city waits an hour for its money. |

So the crow carries the risk. It is small, because it ends with the flight, and the crow still has a list with the city's signature under every line. It can show that list to anybody, and it need not fly for that city again. But no money moves because of it.

**A judge does not solve this.** One could name a judge who reads the list. But the verdict on a deal pays all of the price or none of it. It cannot pay 1,526 coins out of 5,000. A sum in between needs both signatures.

**How strangers can make the risk smaller.** Hold less and settle more often: the risk is never more than what was earned since the last split. Or work with somebody who has something to lose. Or give each side a reason to sign. We have built none of these.

**A player who closes the page.** After 55 minutes both agents sign everything back to the city. If our own program is dead too, the deadline does the same five minutes later.

## What is checked, and by whom

| What | Who looks at it |
|---|---|
| The terms are the ones that were offered, the hold is the agreed sum | Each agent, with Crow's client, before it signs |
| Two of Crow's servers give the same answer to the reads that matter | Each agent, with Crow's client |
| Every line: price, stops, total, the line before, the other's signature | The two agents, by themselves |
| The split has both signatures, adds up to the price, and pays nobody but the two | Crow |
| The split is what the lines say | The two agents, by themselves |
| The prices were really offered, the forks come in order, the extras were really there | This game's server. It chose the seed, so it can make every offer again and compare. |
| The stops were really reached | Nobody. The page says so, and the server believes it. |

Crow never sees the lines. The record of a flight must not say that Crow looked at the jobs, because it did not. Its part is the hold, the rules for letting go of it, and a public record that anybody can read.

The last row is the usual limit of a game on a page. It is fine while the prize is worth nothing.

## The limits

`node tools/caps.js` makes both tables from the numbers at its top. They assume 12 offers in a flight, one every 10 seconds, and a new flight every 4 minutes. Nobody has been watched for an hour, so that is a guess. Gas and posts are from receipts. The gets are counted from the client and are a little higher when the chain is slow. The limits are the ones Crow's documentation named on 24 December 2026.

**What an hour costs.** Crow's relayer pays the gas. 20 gwei is the most it accepts.

|  | a deal per offer | a deal per flight | a deal per session |
| --- | --- | --- | --- |
| **1 player, one hour** | 180 deals | 15 deals | 1 deal |
| posts | 1,260 | 90 | 6 |
| gets | 5,940 | 465 | 31 |
| transactions | 540 | 30 | 2 |
| test ETH at 1 gwei | 0.167 | 0.0112 | 0.000744 |
| test ETH at 20 gwei | 3.34 | 0.223 | 0.0149 |
| **20 players, one hour** | 3,600 deals | 300 deals | 20 deals |
| posts | 25,200 | 1,800 | 120 |
| gets | 118,800 | 9,300 | 620 |
| transactions | 10,800 | 600 | 40 |
| test ETH at 1 gwei | 3.34 | 0.223 | 0.0149 |
| test ETH at 20 gwei | 66.7 | 4.47 | 0.298 |
| **1,000 players, one hour** | 180,000 deals | 15,000 deals | 1,000 deals |
| posts | 1,260,000 | 90,000 | 6,000 |
| gets | 5,940,000 | 465,000 | 31,000 |
| transactions | 540,000 | 30,000 | 2,000 |
| test ETH at 1 gwei | 167 | 11.2 | 0.744 |
| test ETH at 20 gwei | 3,336 | 223 | 14.9 |

**When each limit stops the first player,** if everybody takes off at the same moment. A cell reads: this shape, so many players.

| Limit | per offer, 1 | per offer, 20 | per offer, 1,000 | per flight, 1 | per flight, 20 | per flight, 1,000 | per session, 1 | per session, 20 | per session, 1,000 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| real deals a day, this game | 5 min 20 s | 10 s | at once | 1 h 20 min | 4 min | at once | 20 h | 1 h | at once |
| test money, asked for 5,000 at a time | 53 min 40 s | 1 min 20 s | at once | 36 min | at once | at once | at once | at once | at once |
| test money, asked for 1,000,000 at a time | not in a day | not in a day | 9 min 30 s | not in a day | not in a day | 4 min | not in a day | not in a day | at once |
| funded game deals a day | 12 min 40 s | 20 s | at once | 2 h 40 min | 8 min | at once | not in a day | 2 h | at once |
| new game deals a day | 40 min | 1 min | at once | 8 h | 24 min | at once | not in a day | 6 h | at once |
| writes of game deals, 60 a minute | not in a day | at once | at once | not in a day | not in a day | at once | not in a day | not in a day | not in a day |
| reads of game deals, 600 a minute | not in a day | at once | at once | not in a day | not in a day | at once | not in a day | not in a day | not in a day |
| funded deals a day, one client | 32 min 40 s | 50 s | at once | 6 h 40 min | 20 min | at once | not in a day | 5 h | at once |
| funded deals a day, everybody | 1 h 5 min | 1 min 40 s | at once | 13 h 20 min | 40 min | at once | not in a day | 10 h | at once |
| all requests, 500 in ten seconds | not in a day | not in a day | at once | not in a day | not in a day | at once | not in a day | not in a day | not in a day |
| 1 test ETH, at 1 gwei | 6 h | 18 min | 22 s | 4 days | 4 h 29 min | 5 min | 56 days | 3 days | 1 h 21 min |
| 1 test ETH, at 20 gwei | 18 min | 54 s | 1 s | 4 h 29 min | 13 min | 16 s | 3 days | 3 h 22 min | 4 min |

What to read in it:

- **A deal per flight gives one player 80 minutes**, until the 20 deals of the day are used up. With a deal per offer it is 5.
- **Twenty players get one round** with a deal per flight, and one hour with a deal per session. Then the day is over.
- **A thousand players cannot all start** on a test network that everybody shares. No shape changes that.
- **Money is not the problem.** At 1 gwei one test ETH lasts one player four days with a deal per flight. The daily counts stop everybody much earlier.
- **Ask for test money once.** The faucet answers an address once an hour. With 5,000 test dollars at a time it stops the tenth flight, after 36 minutes. With a million at a time it is no limit for a player.

## So the game brings its own Crow

Nonstop play and a shared test network do not fit together. So every flight runs against a stand-in: a small copy of the part of Crow's API that a flight needs, inside this program (`server/standin.js`). It keeps the rules that matter here. It wants the right signatures, the right order and the exact sum. It gives the money back after the deadline. It answers the same request twice with the same answer. It has no network, no chain and no real money.

The two agents do not know the difference. They use Crow's own client, unchanged, and only the address is another one. Every flight has a record at `/api/flight/<its ID>` with the hold, the lines, the split and each request that was sent, with its size.

**What one flight costs here.** 12 jobs, on a laptop, a hundred flights: 6 posts and 28 gets, 6 kB sent and 32 kB received, about 0.11 seconds of the processor. 18 of the gets are for the same small file at the two servers, because the client compares their answers before each signature. The very first flight has two more posts, for test money. The answer at take-off does not wait for any of this.

**How far that goes.** A thousand players without a pause would keep one processor busy for about half of the time. The server keeps the newest 2,000 flights for at most a day: more than six hours of history with twenty players, and eight minutes with a thousand. One place can start 30 flights in a minute. A player who flies cannot reach that.

**The switch.** `FLIGHTS_ON_CROW=on` before `npm start` sends flights to the real test network. It is off, and a person has to turn it on. Even then only the first ten flights of a day go there, so that something is left for others. The rest use the stand-in, and nobody has to stop playing.

## What we do not know

- **No flight has run on the real test network yet.** The code for it was tested against the stand-in with answers that come late, as on a chain. The offers, holds and splits of other deals are the same calls, and they worked there. But a split with exact sums is new to us. Until now we only asked for a share in percent.
- **The stand-in is our reading of Crow's documentation.** Where we read it wrong, both sides of our tests are wrong in the same way.
- **Two strangers.** Here one program holds the keys of both agents and writes all lines at landing, because the page tells how the flight went only then. Two agents on two computers would have to sign each line when it happens and would need a rule for a line that gets lost. The lines are made for that. We have not tried it.
