<div align="center">

# 🍷 The Cellar

**My wine cellar, set out like a restaurant wine list.**

What's in the cellar, what's on its way, and what's been opened.

[![Tests](https://github.com/fatmosthegreat/cellartracker/actions/workflows/test.yml/badge.svg)](https://github.com/fatmosthegreat/cellartracker/actions/workflows/test.yml)

### [Browse the cellar →](https://fatmosthegreat.github.io/cellartracker/)

<a href="https://fatmosthegreat.github.io/cellartracker/">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/home-dark.png">
  <img src="docs/home-light.png" alt="The front page: totals, a timeline of when to open each bottle, and the list with vintages, drinking windows and prices" width="760">
</picture>
</a>

<sub>Shown with sample bottles.</sub>

</div>

## What you can do

| You can… | |
|---|---|
| 🍾 **Browse** | Every bottle with its vintage, region, grape, price and drinking window |
| ⏳ **See when to open** | A timeline of drinking windows: opening soon, closing soon or overdue |
| 🔎 **Search** | "pinot 2018" or "romanee", accents or not. Start with "notes" to search tasting notes |
| 📊 **Look at the numbers** | What's ready to drink, splits by colour, grape and region, ratings and value |
| 📝 **Read tasting notes** | Tap an opened bottle for its rating, notes and when it was opened |
| 🖨️ **Print a wine list** | A clean, menu-style printout of any part of the cellar |
| 📱 **Keep it on your phone** | Add to Home Screen opens it full-screen, in light or dark mode |

## Who can do what

| | Anyone with the page's link | Invited guests on Telegram | Me |
|---|:---:|:---:|:---:|
| Browse, search and see stats | ✅ | ✅ | ✅ |
| Print the list | ✅ | | ✅ |
| See prices, notes, locations, order details and the Watchlist | If I share them | If I share them | ✅ |
| See bottles I've hidden | | | ✅ |
| Suggest a wine from a photo of its label or a rough name, read by AI | | ✅ | |
| Add bottles the same way, with AI | | | ✅ |
| Edit, open, rate or delete bottles | | | ✅ |
| Get reminders | | | ✅ |

- **Visitors** need no account or login: just open the link.
- **Guests on Telegram** are a few friends I've invited myself. The bot is private and doesn't answer anyone else.
- **I** log in on the page with a passkey, under *Owner login* at the bottom.

<div align="center">
<table>
<tr>
<td align="center">
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/stats-dark.png"><img src="docs/stats-light.png" alt="The stats card: bottles by colour, grape and region" width="300"></picture>
<br><b>The cellar in numbers</b>
</td>
<td align="center">
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/tasting-dark.png"><img src="docs/tasting-light.png" alt="A tasting card: the wine, its rating, when it was opened and the tasting notes" width="300"></picture>
<br><b>A tasting card</b>
</td>
</tr>
</table>
</div>

## The details

<details>
<summary><b>The list and the timeline</b></summary>
<br>

- **In the cellar:** every bottle, ordered by colour, then producer.
- **On order:** bottles bought but not here yet, marked for collection or delivery, with the date they're due. Their drinking window shows once they arrive.
- **Watchlist:** wines I'm keeping an eye on but haven't bought, with the lowest price seen, where and when. It only shows when I choose to share it.
- **Consumed:** every bottle opened, newest first, with the average rating, money spent, best bottle and favourite producers and grapes.
- **When to open:** up to 5 bottles at a time.
  - *All* has every bottle in the cellar with a drinking window, pinned ones on top. *Show more* opens the rest.
  - *Opening* is next year, *Closing* is this year or next, and *Overdue* is past its window. Each only shows when it has a bottle.
- **Totals:** the cost "on the shelf" leaves out bottles on order until they arrive.

</details>

<details>
<summary><b>Stats</b></summary>
<br>

*More stats*, under the totals, opens the cellar in numbers.

- **The cellar:** what's ready to drink, what to hold, and the split by colour, grape and region.
- **Opened bottles:** how many, by the same splits.
- **Ratings:** average, median, the top-rated bottles, and averages by colour, grape and region.
- **Value:** the total, average, median and spread of prices, and the priciest bottles. It covers bottles in the cellar and already opened, and only shows when prices are shared.

</details>

<details>
<summary><b>Printing</b></summary>
<br>

Search first to print only some wines, say "chardonnay". Then choose:

- **Sections:** in the cellar, on order, consumed, and the Watchlist when it's shown.
- **Only the ones to drink now.**
- **What each line shows:** prices, drinking windows, notes and where bottles are.

Save as a PDF from the print dialog.

</details>

## Behind the scenes

I look after the cellar from the page itself, or by messaging a Telegram bot.

| On the page | In Telegram |
|---|---|
| ✨ Photograph a label or type a rough name, and AI fills in the details | 📷 Send a photo of a label to add the bottle |
| ✏️ Add, edit and delete, mark orders as arrived, record opened bottles | 💬 Rate a bottle just by replying `8.5 lovely, still tight` |
| 👀 Buy a wine off the Watchlist in a tap or two | 🏷️ Track the lowest price seen for a wine |
| 🔒 Choose exactly what friends can see | ⏰ Get reminders when a window opens or closes, or an order is due |

<details>
<summary><b>More on running it from the page</b></summary>
<br>

- **✨ Fill in with AI:** spelling mistakes are fine. It finds the producer, wine, vintage, colour, grape and region without wiping anything already typed, and nothing is saved until I've checked it.
- **Adding a wine that's already there:** its count goes up instead of listing it twice.
- **Opened one:** records the date, how many, a rating and tasting notes, and moves the bottle to Consumed.
- **Pinning:** up to 5 bottles can be pinned to the top of the timeline.
- **Undo:** +1 bottle and marking an order as arrived can be undone, and a half-filled form asks before it closes.
- **Lists:** colours, grapes, regions, storage places and the currency come from the Google Sheet, so they can change without touching the code.
- **Watchlist:** wines are added from Telegram. *Bought it* opens the form already filled in and takes the wine off the list. *Remove* just takes it off.
- **What friends see:** prices, where a bottle is, order details, cellar notes and tasting notes can each be hidden, and the Watchlist can be shown. Single bottles can be hidden too.
  - Hidden details are never sent to anyone who isn't logged in. A hidden price shows as \*\*.
  - Prices and the Watchlist are hidden to start with.
  - Bottles hidden from friends are left off printouts unless I ask for them.

</details>

<details>
<summary><b>Every Telegram command</b></summary>
<br>

**Looking things up** (me and guests)

| Command | What it does |
|---|---|
| `/cellar` | Everything in the cellar and on order |
| `/ready` | Bottles in their drinking window now |
| `/closing` | Drinking windows ending this year or next |
| `/incoming` | Bottles on order, with when they're due |
| `romanee 2018` | Any message that isn't a command searches the cellar. `/search` does the same |
| `/notes corked` | Search the tasting notes of opened bottles |
| `/stats` | Counts, and splits by colour, grape and region |
| `/stats collection` `/stats consumption` `/stats ratings` | One part in more detail. Add a word to narrow it, e.g. `/stats ratings burgundy` |
| `/value` or `/value burgundy` | What bottles cost: each wine, the total, average, median, spread and the priciest |
| `/value consumed` | The same for opened bottles only |
| `/help` | Lists the commands |

**Making changes** (only me)

| Command | What it does |
|---|---|
| 📷 *a photo of a label* | Add that bottle. A caption is kept as its notes |
| `/add 2019 rousseau gevrey / 150` | Add a bottle by name, with the price after the `/`. Spelling mistakes are fine |
| `/order 2019 rousseau gevrey / 150` | Add a bottle on its way. Tap 📦 Collect or 🚚 Delivery, then send when it's due |
| `/watch 2019 rousseau gevrey / 180 @ wine connection` | Keep an eye on a wine, with the price and where it was seen. Seeing it cheaper updates the lowest price |
| `/watchlist` or `/watchlist burgundy` | The wines being watched. Guests can use it when the Watchlist is shared |
| `/opened jadot` | Pick a bottle, confirm, then rate it if I like |
| `/arrived` | Move a bottle on order into the cellar |
| `/add1 jadot` | Add one more of a wine that's already there |
| `/guests` | Who can use the bot, with a button to remove each |

**Only for guests**

| Command | What it does |
|---|---|
| `/suggest 2019 rousseau gevrey`, or 📷 *a photo of a label* | Suggest a wine. AI works out which one it is, and I get it with 👀 Watch and ❌ Ignore |

</details>

<details>
<summary><b>How the bot works</b></summary>
<br>

- **Drafts:** a new bottle comes back as a draft, and nothing is saved until I tap a button.
  - ✅ **Add** saves it, or adds to the count if the wine is already there. 👀 **Watch instead** puts it on the Watchlist.
  - ✏️ **Fix** sends the details as text to edit. 🔁 **Retry** reads it again with a stronger AI. ❌ **Cancel** drops it.
  - Changes can also just be typed: `2028-2040`, `price 150`, `due friday 3pm`, or several at once, `vintage 2019, price 150`.
- **Ratings:** after a bottle is opened, the bot asks how it was. Reply `8.5 lovely, still tight`, `9/10` or just `7`, or skip it. A note goes above any the bottle already had.
- **Reminders:** at most one message a day, only when something is due:
  - a drinking window opens, or has about six months left
  - an order is due tomorrow or today
  - once a week, for orders that are overdue or have no date
- **Guests:** by invitation only. The bot ignores everyone else.
  - They see only what visitors to the page see: no hidden bottles, and no hidden prices or notes.
  - They can't change anything, and each has a small daily and monthly allowance of AI look-ups.

</details>

<div align="center">
<br>
<sub>The bottles live in a Google Sheet. The page is plain HTML, CSS and JavaScript, with no frameworks.</sub>
</div>
