# Black Women's Suffrage Collection

The [Black Women’s Suffrage Digital Collection](blackwomenssuffrage.dp.la/) is a collaborative project to provide digital access to materials documenting the roles and experiences of Black Women in the Women’s Suffrage Movement and, more broadly, women’s rights, voting rights, and civic activism between the 1850s and 1960.

Live site: [Black Women’s Suffrage Digital Collection](blackwomenssuffrage.dp.la/)

## Things you need to have preinstalled for this project

[Node](https://nodejs.org/en/download/)

[NPM](https://www.npmjs.com/get-npm)

## Getting Started

### Check this project out from GitHub

Open your terminal and find where you'd like it to be saved by using [terminal commands](https://www.codecademy.com/articles/command-line-commands)

Run `$ git clone https://github.com/dpla/black-womens-suffrage.git`

### Install Dependencies 

Once the project is saved, `cd` to your local `black-womens-suffrage` folder and run `npm install`

### Start Server

While in your local `black-womens-suffrage` folder run `npm run dev`

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Google Analytics

The site reports to a GA4 property. Its `G-` measurement ID is the `GA_TRACKING_ID` value in `.github/workflows/docker-ecr.yml`, passed to the build as `NEXT_PUBLIC_GA_TRACKING_ID`. A build with no ID loads no GA script. To send hits from a local build, set `NEXT_PUBLIC_GA_TRACKING_ID` in `.env.local`.

**Page views.** The `config` call on load sends the first page view. After that, `lib/gtag.js` sends one `page_view` event per client-side navigation. GA4's Enhanced Measurement can also send a page view on every history change. Turn that off in the property (Admin → Data streams → Enhanced measurement → "Page changes based on browser history events"), or each navigation counts twice.

**Events.** `lib/buildGaEvent.js` builds item events and `lib/gtag.js` sends them.

| Event | Fired from |
|---|---|
| `item_view` | Item page load |
| `click_through` | Click on an item's link to the partner site (item page, search results) |

Each event carries `dpla_id`, `item_title`, `partner`, `contributor` and `collection`, cut to GA4's 100-character limit. GA4 shows a parameter in reports only after it is registered as an event-scoped custom dimension (Admin → Custom definitions).

## Cypress Testing

The `package.json` includes scripts to run the tests in the Cypress Test Runner or in terminal.

To open the Cypress Test runner: `npm run cy:open`

To run all tests in terminal: `npm run cy:run`

## Technologies Used

[React](https://reactjs.org/)
[Next](https://nextjs.org/)
[Cypress](https://www.cypress.io/)
[Sass](https://sass-lang.com/)

## Credits

Concept + Ideation:	Samantha Gibson

Curation + Partnerships:	Shaneé Yvette Murrain

Copywriting:	Kathleen Williams

Historical Review:	Alison M. Parker, Ph.D., historian and author, [Unceasing Militant: The Life of Mary Church Terrell](https://uncpress.org/book/9781469659381/unceasing-militant/)

Design:	[Jasmine A. Lockwood](http://www.jasminelockwood.com/)

Data Engineering:	Audrey Altman, Michael Della Bitta

Development:	Audrey Altman, Kiara Contreras, Michael Della Bitta, Scott Williams

DPLA’s Statement on Potentially Harmful Content:	Audrey Altman, DPLA Metadata Working Group Members

Copyrighted Images:	Collection of the Massachusetts Historical Society; National Portrait Gallery, Smithsonian Institution; Schomburg Center for Research in Black Culture, Photographs and Prints Division, The New York Public Library; The Stephen H. Hart Research Center, History Colorado; WUSTL Digital Gateway Image Collections & Exhibitions

## License
[MIT](https://choosealicense.com/licenses/mit/)

This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).
