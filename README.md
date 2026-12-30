# The Cellar

My wine cellar, as a list you can browse: **[fatmosthegreat.github.io/cellartracker](https://fatmosthegreat.github.io/cellartracker/)**

It's set out like a restaurant wine list: what's in the cellar, what's on its way, and what's been opened.

## Features

**Browsing the cellar**
- **In the cellar:** every bottle, with its vintage, producer, region, grape, price paid and drinking window, grouped by colour.
- **On order:** bottles bought but not here yet, marked for collection or delivery, with the date they're due. Their drinking window shows once they arrive.
- **Watchlist:** wines I'm keeping an eye on but haven't bought, each with the lowest price seen, where and when. Visitors only see it when I choose to show it.
- **When to open:** a timeline of drinking windows, with a line for today, kept short at up to 5 bottles. Chips pick which: *All* (every bottle, the ones pinned from Edit on top, with *Show more* past the first 5), *Opening* next year, *Closing* this year or next, and *Overdue*; those three only show when they have a bottle. Each bottle is marked *Drink now*, *Not ready* or *Past its window*.
- **Search** by producer, wine, region, grape, colour or vintage. Every word you type must match, so "pinot 2018" finds the 2018 Pinot Noirs, and accents don't matter, so "romanee" finds "Romanée". Start with "notes" to search the tasting notes of opened bottles instead, e.g. "notes corked".
- **Filters** for everything, In the cellar, On order, Consumed, and the Watchlist when it's shown.
- **Totals** at the top: bottles in the cellar, on order and consumed, and what the bottles on the shelf cost (bottles on order aren't counted until they arrive).
- **Stats:** *More stats* under the totals opens the cellar in numbers.
  - **The cellar:** what's ready to drink, what to hold, and the split by colour, grape and region.
  - **Opened bottles:** what you've opened, by the same splits.
  - **Ratings:** average, median, the top-rated bottles, and average ratings by colour, grape and region.
  - **Value:** the total, the average, median and spread of prices, and the priciest bottles. It counts bottles in the cellar and already opened, but not ones still on order. Value only shows when prices aren't hidden.
  - **Same as the Telegram bot:** these are the same figures as the bot's `/stats` and `/value`.

**Bottles already opened**
- **Consumed:** every bottle opened, newest first.
- **Tasting cards:** tap a bottle to see its rating, tasting notes, region, grape, the date it was opened, the price and when it was bought.
- **Drinking history:** how many bottles, average rating, money spent, the best bottle, and favourite producers and grapes.

**Anywhere**
- **Print the list:** a clean, menu-style printout, or a PDF from the print dialog. Search first to print only some wines (say "chardonnay" or "vosne romanee"), then pick the sections (in the cellar, on order, the Watchlist when it's shown, consumed), only the ones to drink now, and whether prices, drinking windows, notes and where bottles are show. Bottles I hide from friends are left off unless I ask for them.
- **Home-screen app:** on a phone, **Add to Home Screen** opens it full-screen with its own icon.
- **Light and dark mode**, following your device.

**For me, the owner**
- **Editing:** add, edit, record opened bottles and mark orders as arrived from the page, after logging in with a passkey. Quick changes like +1 bottle can be undone from the message that confirms them, and a half-filled form asks before it's closed.
- **✨ Fill in with AI:** Add a bottle opens on it, ready to type ("Fill in yourself" opens the form instead): type a rough name (spelling mistakes are fine) or take or choose a photo of the label (shown as a preview you can remove), and the form fills in the producer, wine, vintage, colour, grape and region it finds, without wiping anything you've typed, ready to check and save.
- **👀 Watchlist buttons:** wines are added from the Telegram bot. On the page, each one also shows me which guest suggested it, and has two buttons:
  - **Bought it:** opens the Add form already filled in, to add the wine to the cellar or as on order, and takes it off the Watchlist.
  - **Remove:** takes a wine off.
- **Showing the Watchlist to friends:** off until I tick it in ⚙️ Settings. Friends then see the wines without the buttons, and guests can use /watchlist in the bot. Prices, shops and notes stay hidden if I hide those, and who suggested a wine is never shown.
- **Hide from friends:** keep particular bottles out of the public list.
- **⚙️ Settings:** choose what friends see: prices, where a bottle is, order details, cellar notes and tasting notes can each be hidden, and the Watchlist can be shown. Hidden details are never sent to anyone who isn't logged in; a hidden price shows as **. Prices and the Watchlist are hidden to start with.
- **Telegram bot:**
  - look up the cellar from Telegram (everything, what's ready to drink, windows closing soon, what's on order, search, and `/stats`: counts and breakdowns of the collection, what's been drunk and ratings), see what your bottles cost with `/value`, the one place for prices: each wine, the total, the average, median and spread, and your priciest bottles, for bottles in the cellar and already opened but not ones still on order, for everything or part of it, or only what you've opened (e.g. /value burgundy, /value consumed pinot noir), search past tasting notes (/notes), and record opened or arrived bottles (opening a bottle asks you to confirm first, then asks how it was: reply with a rating out of 10 and a note, e.g. 8.5 lovely, still tight, or skip it; the note goes above any notes the bottle already had)
  - send a photo of a label, or type a wine's name with /add (spelling mistakes are fine, and the price can follow a /, e.g. /add 2019 rousseau gevrey / 150), to add that bottle: the bot works out the producer, wine, vintage, colour, grape and region, and shows a draft listing every detail (the missing ones marked) to check, fix or retry before anything is added. Changes are typed plainly, e.g. `vintage 2019, price 150` or `2028-2040`, as a reply or just as the next message
  - keep an eye on a wine without buying it: /watch with its name, the price and where you saw it (e.g. /watch 2019 rousseau gevrey / 180 @ wine connection), or 👀 Watch instead on a label photo's draft. /watchlist shows them with the lowest price seen, where and when; seeing a wine again at a lower price updates it
  - a bottle you've ordered is added the same way with /order: one tap on the draft says whether you're collecting it or having it delivered, then the bot asks when it's due (e.g. 5 Dec, friday, tomorrow 3pm)
  - reminders when a wine's drinking window opens
  - a reminder six months before a window closes
  - a reminder the day before and the day bottles on order are due to be collected or delivered, and a weekly nudge while they're overdue or have no due date
  - guests can look up the cellar too, by sending the bot a join phrase I give them, following the same visibility settings as the website without seeing hidden bottles or changing anything, and I can see and remove them from the bot with /guests. Guests can suggest a wine with /suggest or a photo of its label; it comes to me to add to my watchlist or ignore, and each guest has their own small daily and monthly allowance of look-ups

The list is read-only for visitors. The data lives in a Google Sheet.
