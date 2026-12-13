# SortWise

**Learn it. Sort it. Make a difference.**

**Play it now: <https://harutokutoda.github.io/sortwise/>**

SortWise is a free, mobile-friendly game that teaches you how to sort everyday waste correctly, then helps you do it in real life. There is nothing to install and no account to create. It runs in any modern browser, and your progress stays on your own device.

Most recycling goes wrong at the bin. SortWise helps you learn where things belong through quick games, short lessons and a searchable item guide.

## What's inside

| Part | What it does |
| --- | --- |
| **Sort Game** | A 6-item **Quick Check** (no hints) that measures how well you sort, and a 10-item **Sorting Round** with an explanation and disposal tip after every answer. |
| **Clean Up!** | A drag-and-drop game set in 7 places: street, kitchen, school, park, beach, market and bedroom. Drag each piece of trash into the right bin. Wrong bins give hints. Includes a stopwatch and an optional timed challenge. |
| **Learn Center** | Five short lessons, each with a mini-quiz: the six bins, contamination, look-alike items, special waste, and reduce and reuse. |
| **Waste Lookup** | Search an item such as "battery" or "pizza box" to see which bin it goes in and why. Handles common alternative names and small typos. |
| **Progress Dashboard** | Your accuracy by bin, your first Quick Check compared with your latest, items to practise, lessons completed and your best times. |

## The six bins

SortWise uses six general categories: **Organic**, **Paper & Card**, **Plastic & Metal**, **Glass**, **Special Waste** (batteries, electronics, medicines, chemicals) and **General**.

These are general defaults and are not tied to any one city. Local collection rules differ, and some places merge or split these bins. Items where rules commonly vary are marked in the game. Always check what your local service accepts.

## Does it help people learn?

The **Quick Check** is designed to measure learning. Take it first to set a baseline, then play rounds and read the lessons, then retake it. The dashboard shows your first score next to your latest.

Each check uses six random items, so a single result can be partly luck. Several checks give a clearer picture. You can download your results as a JSON file from the dashboard.

## Run it locally

SortWise is plain HTML, CSS and JavaScript, with no build step and no dependencies. Because the pages load their data from JSON files, open them through a local web server instead of double-clicking the files:

```bash
git clone <this repository>
cd sortwise
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Privacy

SortWise has no accounts, no analytics and no server. Your scores, lesson progress and best times are saved in your browser's local storage on your device. You can download or reset them from the dashboard at any time.

## Project structure

```text
sortwise/
├── index.html        Home
├── game.html         Quick Check and Sorting Round
├── street.html       Clean Up! drag-and-drop game
├── learn.html        Learn Center
├── lookup.html       Waste Lookup
├── dashboard.html    Progress Dashboard
├── css/              Styles for each page
├── js/               app.js (shared shell), game.js, street.js, scenes.js,
│                     learn.js, lookup.js, progress.js
├── data/
│   ├── waste-items.json   Every item: bin, explanation, tip, alternative names
│   ├── lessons.json       Lesson text and quiz items
│   └── locations.json     Clean Up! places and the items found in each
└── assets/           Icons and images
```

## Contributing content

Most of SortWise is data, so you can improve it without touching the code.

- **Add or fix an item:** edit `data/waste-items.json`. Each item needs an `id`, `name`, `emoji`, `category`, `why`, `tip` and a `difficulty` from 1 to 3. Add `aliases` so the Lookup can find it by other names, and `"varies": true` if rules differ by area.
- **Change a lesson:** edit `data/lessons.json`. Quiz questions reference item `id`s.
- **Add a Clean Up! location:** add an entry to `data/locations.json` listing item `id`s, and a matching scene in `js/scenes.js`.

Suggestions and corrections are welcome, especially for items whose rules differ between regions.

## Sources and accuracy

SortWise gives general guidance, and rules differ by town and country. Items that vary are marked "varies by area" in the app. Always check your local rules. Guidance was cross-checked against:

- [Recycle Now: food and drink cartons](https://recyclenow.com/what-to-do-with/food-drink-cartons-0)
- [NLWA: aluminium foil](https://www.nlwa.gov.uk/reducereuserecycle/recycle/whatcanwerecycle/aluminium-foil)
- [NLWA: bottle tops](https://www.nlwa.gov.uk/reducereuserecycle/recycle/whatcanwerecycle/bottle-tops)
- [FOX9: don't crush cans and containers](https://www.fox9.com/news/do-not-crush-cans-containers-before-recycling-them-mn-official)
- [Earth911: polystyrene recycling in 2026](https://earth911.com/how-to-recycle/the-state-of-polystyrene-recycling-in-2026/)
- [Minnesota PCA: thermal paper receipts](https://www.pca.state.mn.us/green-chemistry/bpa-thermal-paper)
- [NSW EPA: coffee cups](https://www.epa.nsw.gov.au/sites/default/files/18p1275-bintrim-factsheet-coffee-cups.pdf)
- [AF&PA: greasy pizza boxes](https://www.afandpa.org/news/2023/can-i-recycle-greasy-pizza-box)
- [FDA: disposing of unused medicines](https://www.fda.gov/consumers/consumer-updates/where-and-how-dispose-unused-medicines)
- [US EPA: disposing of CFLs](https://www.epa.gov/cfl/recycling-and-disposal-cfls-and-other-bulbs-contain-mercury)
- [US EPA: composting at home](https://www.epa.gov/recycle/composting-home)
- [Wisconsin DNR: plastic bags](https://dnr.wisconsin.gov/topic/Recycling/bags.html)

## Built with

HTML, CSS and vanilla JavaScript. Hosted as a static site. Fonts are Fraunces and Nunito from Google Fonts.

Built for Arbiter Hacks V1 (Theme Track).
