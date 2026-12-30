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

Visitors can look but not change anything. Some details, such as prices, only show when I choose to share them.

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
- **Undo:** quick changes like +1 bottle can be undone, and a half-filled form asks before it closes.
- **Watchlist:** wines are added from Telegram. *Bought it* opens the form already filled in and takes the wine off the list. *Remove* just takes it off.
- **What friends see:** prices, where a bottle is, order details, cellar notes and tasting notes can each be hidden, and the Watchlist can be shown. Single bottles can be hidden too.
  - Hidden details are never sent to anyone who isn't logged in. A hidden price shows as \*\*.
  - Prices and the Watchlist are hidden to start with.
  - Bottles hidden from friends are left off printouts unless I ask for them.

</details>

<details>
<summary><b>More on the Telegram bot</b></summary>
<br>

**Looking things up**

| Command | What it does |
|---|---|
| `/cellar` `/ready` `/closing` `/incoming` | Everything, what to drink now, windows closing soon, and orders on their way |
| `/stats` | Counts, splits and ratings, the same figures as the page |
| `/value burgundy` | What bottles cost: each wine, the total, the average and the priciest |
| `/notes corked` | Search past tasting notes |
| *any other text* | Search the cellar |

**Making changes**

| Command | What it does |
|---|---|
| `/add 2019 rousseau gevrey / 150` | Add a bottle, with its price after the `/` |
| `/order 2019 rousseau gevrey / 150` | Add a bottle on its way; the bot asks if it's collected or delivered, and when |
| `/watch 2019 rousseau gevrey / 180 @ wine connection` | Keep an eye on a wine. `/watchlist` lists them, and a lower price updates it |
| `/opened` `/arrived` `/add1` | Record a bottle opened or arrived, or one more of a wine |

- **Drafts:** every new bottle comes back as a draft to check first. Changes are typed plainly, such as `vintage 2019, price 150` or `2028-2040`.
- **Ratings:** after opening a bottle, the bot asks how it was. A note goes above any the bottle already had.
- **Reminders:** when a window opens, six months before one closes, and around the day an order is due.
- **Guests:** friends with the join phrase can look things up, seeing only what the page shows visitors. They can suggest a wine with `/suggest` or a photo of its label, and I decide whether to watch it. `/guests` lists them and removes them.

</details>

<div align="center">
<br>
<sub>The bottles live in a Google Sheet. The page is plain HTML, CSS and JavaScript, with no frameworks.</sub>
</div>
