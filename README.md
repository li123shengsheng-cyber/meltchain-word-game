[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/li123shengsheng-cyber/meltchain-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/li123shengsheng-cyber/meltchain-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# MELTCHAIN — The Word Game That Melts

An original word game built for the make.fun **Build a Word Game People Want to Play** bounty (`u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`).

## The wordplay

Chain words by **last letter → first letter**: GARDEN → **N**EST → **T**IGER → **R**IVER…

**The twist — words melt.** Every 12 seconds the tail word loses its last letter, so the letter your next word must start with *changes while you are thinking*. NEST melts to NES, and suddenly you need an **S** word, not a T word. A word that melts down to two letters drips away completely and the chain re-roots on the word before it.

## Rules & controls

- Type a word, press **Enter** (or *Play word*). It must start with the tail word's last letter, be at least 3 letters, not repeat a word already in the chain, and be in the built-in word list (900+ common words, embedded in `game/src/words.js` — fully offline).
- **Score:** 5 points per letter, **+20** for words of 7+ letters. Answering within 6 seconds builds a streak multiplier up to **×4**.
- **💡 Hint** button: shows example words for the letter you need, for −5 points.
- **Win:** reach **300 points in 90 seconds**. **Lose:** the clock runs out, or 3 strikes (wrong starting letter, repeat, or unknown word).
- The on-screen melt bar shows exactly when the next letter drips off; the tail word is outlined in orange with its melting letter underlined.

## Screenshots

| Shot | What it shows |
| --- | --- |
| `1-start.jpg` | Title + full how-to-play panel (rules, twist, controls, win/lose) |
| `2-play.jpg` | A chain in progress (GARDEN→NEST→TIGER→RIVER→ROCKET) with score, streak, melt warning feedback |
| `3-end.jpg` | End of round: win banner, final chain, longest word / best streak / melts stats |

## Tech

- Plain static files under `game/` — no build step, no network, no libraries. Opens in desktop Chrome from any static server.
- Source split by job: `config.js` (tuning), `words.js` (embedded dictionary + seeds), `game.js` (pure rules engine: validate / score / melt / streak / hints — also testable in Node), `shots.js` (deterministic `?shot=start|play|end&seed=N` screenshot scenes staged through the real rules), `main.js` (DOM rendering, input, clock + melt timer).

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts` library.

## License

MIT — see [LICENSE](LICENSE).
