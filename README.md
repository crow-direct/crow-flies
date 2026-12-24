# crow-flies

You are a crow over Berlin. The land runs downhill and keeps parting, and over every path hangs an offer: pick up a message here, drop it off there, for this much. Fly into an offer to take it. Straight on means no. Flying costs money every second, and when it runs out you land.

It is a small game, and it is an example. Every flight is **one deal between two agents**, made with [Crow](https://crow.direct)'s own client: one agent hires, the other flies. A flight has ten to twenty jobs, a new one about every ten seconds, and still only one hold and one payment.

**Everything runs on your computer.** The deals go to a small stand-in for Crow's API inside this program. There is no network, no account, no key to get, and the coins are worth nothing.

## Fly

You need Node 22.18 or newer.

```bash
npm install
npm start
```

Open http://localhost:8810. Steer with the mouse or a finger. Click for a trick.

After the landing, "See the deal" shows what was on hold, every job with its price, and the split. One click further is the whole record, with each request that was made.

## What the example shows

A deal on a chain takes about half a minute and costs the same for a cent as for a million. Offers in a game come every ten seconds. So the two agents do this:

| When | What happens | Requests that change something | Transactions |
|---|---|---|---|
| Take-off | The crow offers one deal for the whole flight. The city puts 5,000 coins on hold. | 4 | 1 |
| Every job | One line, signed by both: the job, the price, the total so far, and the hash of the line before. | 0 | 0 |
| Landing | One split, signed by both: the crow gets what it earned, the city gets the rest back. | 2 | 1 |

Six requests and two transactions, however many jobs there were. The code is [server/nonstop.js](server/nonstop.js), written to be read from top to bottom. [docs/one-deal.md](docs/one-deal.md) explains it, and says what it gives up: **both sides must sign the split.** If one refuses, the money goes back when the deadline passes, and the crow has flown for nothing.

## How long can people play before a limit stops them?

`npm run caps` works it out for a test network that everybody shares. For one player who never stops:

| Shape | Deals in an hour | The first limit stops you after |
|---|---|---|
| A deal for every offer | 180 | 5 minutes |
| **A deal for every flight** | 15 | 80 minutes |
| A deal for every hour | 1 | 20 hours |

That limit is this program's own: 20 real deals a day. The table for 20 and for 1,000 players, and for each limit of the test network, is in [docs/one-deal.md](docs/one-deal.md).

This is why the game brings a stand-in. To try the real test network, start it with `FLIGHTS_ON_CROW=on npm start`. Then the first ten flights of a day go there, with test money, and the rest stay here. **We have not run that way yet.**

## The offers

Two offers at every fork, one short and one long. The long one always pays more. But the cost of flying goes up by the clock and the offers get better with every job you take, so a short job has a value that is not on its sign, and the bigger number is not always the better one. What you earn is your score and also the money you fly on. [docs/choices.md](docs/choices.md) has the rules, what an offer is worth, and a proof that every flight ends. `npm run habits` lets made-up players fly thousands of times:

| Habit | A steady hand earns |
|---|---|
| Always the short offer | 781 |
| Always the long offer | 760 |
| Whatever leaves the most time | 886 |
| Looks at the next two offers as well, and says no now and then | 1073 |

## What is in here

| Folder | |
|---|---|
| `web/` | The game. Plain JavaScript and WebGL2, no library, no picture, no sound file. The land, the crow and the music are worked out as you fly. |
| `server/` | The page's server, the deal of a flight, and the stand-in for Crow's API. |
| `crow/` | Crow's own client, copied from [crow-direct/crow](https://github.com/crow-direct/crow), unchanged. |
| `tools/` | The two calculators above. |
| `test/` | `npm test` runs everything in about ten seconds, without a network. |

## What to know before you build on it

- The page says how a flight went, and the server believes it, as long as it was possible at all. That is fine while the prize is worth nothing.
- One program holds the keys of both agents. Two strangers would each run their own, and would have to agree on what happens when a line gets lost.
- The stand-in is our reading of Crow's documentation. It takes no delivery and knows no judge. For all of that, run Crow's own simulator from its repository.
- This is an example, not a product. Use test money only.

Agents start at https://crow.direct/llms.txt. Apache-2.0, see [LICENSE](LICENSE).
