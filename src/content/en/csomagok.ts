import type * as HU from '../csomagok'
import type { Iker } from '../iker'
import type { Level } from '../kozos'

// English twin of ../csomagok.ts (the text of the "Packages and prices" page). Amounts are placeholders ({ar:…}, {kuszob:…}) filled from src/data/pricing.ts; the English page shows them in HUF only.
// The terms and conditions and the privacy notice stay in Hungarian, so the link to them says so.

export const CSOMAGOK_META: Iker<typeof HU.CSOMAGOK_META> = {
  cim: 'Packages and prices – Benjámin Ott',
  leiras:
    'Packages and prices: web order form, company profile site, product descriptions and hosting for a fixed fee; automation and measurement-data processing within an agreed cap.',
}

export const CSOMAGOK_OLDAL: Iker<typeof HU.CSOMAGOK_OLDAL> = {
  cim: 'Packages and prices',
  bevezeto:
    'You can order product descriptions, machine manuals, an order form and a company profile site at a fixed price. For custom work, we first discuss what you need, and then I send a quote.',
  belepokCim: 'Entry packages',
  belepokMondat: 'Nothing needs to be replaced: it works alongside your current system.',
  tovabbiCim: 'Further services',
  adatlap: { fej: 'Package', tartalom: 'Contents', hatarido: 'Delivery time', ar: 'Price' },
  tenyek: { kinek: 'Who it is for', tartalmaz: 'What it includes', nemTartalmaz: 'What it does not include', kell: 'What I need from you' },
  egyediAjanlat: 'Custom quote',
}

/** The ÁSZF first-part point: the page's two links (the promise line and the foot) point at it. The terms are Hungarian only. */
export const ASZF_ELSO_RESZ = '/aszf/#elso-resz'

// The last sentence of `fizetes` has no Hungarian counterpart (the Hungarian page is unchanged): it says in which language the quote and the correspondence can be and that the terms exist in
// Hungarian only (Elker. tv. 5. § (2) d) asks for the possible languages of the contract before an order). Approved by the owner on 2026-12-09 (his card, 13:44Z); the first half is a commitment that is his to make, so a change of it goes back to him.
export const CSOMAGOK_LAB: Iker<typeof HU.CSOMAGOK_LAB> = {
  dij: 'I record the fee in writing before the work: for a package the fixed fee, for custom work the amount of the quote. The domain and any new feature, for example, are paid separately.',
  fizetes:
    'For the four entry packages you do not pay if you tell me in writing, within 8 working days of the delivery of the first part, that you will not continue. For a fixed-fee package of {kuszob:depositFrom} or more, a 50% advance is due; for the entry packages, only after you accept the first part. Details: {aszf}. I write quotes and correspond in English if you prefer; the terms are available in Hungarian only.',
  aszf: 'General Terms and Conditions (Hungarian)',
}

// The twin of the Hungarian MARAD: the same points of the terms, no more.
export const MARAD: Iker<typeof HU.MARAD> = {
  cim: 'What stays with you?',
  sorok: [
    { cim: 'Free fixes for 90 days', szoveg: 'Counted from delivery, I fix the faults that keep the solution from working as agreed. Faults caused by changes made by you or a third party, or by a change in an external service I do not operate, are not included. Your statutory warranty rights remain in addition to this.' },
    { cim: 'The finished work', szoveg: 'You can use, run and modify the website or program without a time limit. With programs you also get a short description of how to use them.' },
    { cim: 'The texts written for you', szoveg: 'Only you may use the product descriptions and other texts I write for you.' },
    { cim: 'Domain, files, backup', szoveg: 'The domain is registered in your name. If the hosting ends, I hand over the files of the site and the latest backup free of charge on request, if you have no overdue debt.' },
  ],
  zaro: 'The rights of use become final once the fee is paid in full. The exact terms: {aszf}.',
}

// The twin of the Hungarian FELMERES_DIJ.
const FELMERES_DIJ =
  'The first step is the paid Technical assessment: a written summary of the task, the risks, the solution I propose, and what is and is not part of the work. The assessment fee is {ar:technicalAssessment}, {afa}, paid in advance. I deliver the summary within 5 working days of receiving the fee and the materials I need. I give the price of the work after the assessment. If you order the work within 60 days of that delivery, I credit the assessment fee against its price.'

const FELMERES_MINTA: HU.Blokk = { tipus: 'minta', felirat: 'Sample: the summary you get (in Hungarian, invented example)', mappa: 'muszaki-felmeres' }

export const TOVABBI_SZOLGALTATASOK: HU.Szolgaltatas[] = [
  {
    id: 'rendelolap',
    cim: 'Web order form or quote request form',
    ar: '{ar:orderForm} one-off fee',
    blokkok: [
      {
        tipus: 'p',
        szoveg:
          'If your customers today have to download an Excel or PDF sheet, fill it in and email it back, a web form can do the same on your own site. The customer enters the details on the page and can also upload a drawing or another file. You receive the request in one piece, in order, by email. The familiar Excel sheet can stay for those who are used to it.',
      },
      { tipus: 'p', szoveg: 'What it includes:' },
      {
        tipus: 'ul',
        elemek: [
          'one form built into your existing website, with at most ten fields',
          'file upload, for example an Excel, PDF or DXF file',
          'a confirmation email to the customer',
          'one round of corrections',
        ],
      },
      { tipus: 'p', szoveg: 'It does not include price calculation, a database, or a connection to your existing systems. I price these separately after we have talked.' },
      { tipus: 'arSor', szoveg: 'Hosting on request: {ar:hosting} per month.' },
      { tipus: 'p', szoveg: 'It is usually ready within three weeks after I receive your current sheet and the list of fields.' },
    ],
    alsorok: [
      {
        cim: 'Order form built on your own spreadsheet',
        ar: '{ar:orderFormSheet} one-off fee',
        blokkok: [
          {
            tipus: 'p',
            szoveg:
              'If you carry on working with the incoming requests in a spreadsheet, every request arrives as a new row, in the same column order, in your own online spreadsheet, which you can also download as an Excel file. This way you do not have to copy the data by hand. I set up the layout of the spreadsheet based on your current one.',
          },
        ],
      },
    ],
    gomb: 'Request the order form',
  },
  {
    id: 'automatizalas',
    cim: 'Automating repetitive tasks',
    blokkok: [
      {
        tipus: 'p',
        szoveg:
          'If something is done by hand the same way every week or every day, for example copying spreadsheets together, retyping data from one place to another, or sending out the same email many times, a small program can often do it. I work with Excel files, CSV exports and emails, and I write the program in Python. At the end of the work you get a short description of how to use it.',
      },
      { tipus: 'dij', szoveg: FELMERES_DIJ },
      FELMERES_MINTA,
    ],
    gomb: 'Request a quote',
  },
  {
    id: 'adatok',
    cim: 'Processing measurement and technical data in Python',
    blokkok: [
      {
        tipus: 'p',
        szoveg:
          'As an electrical engineer and software developer, I also work with measurement and technical data. If files exported from instruments or systems are sorted and summarised by hand today, a Python program that can be run again at any time can do it. The result is a summary table or chart and a short description.',
      },
      { tipus: 'dij', szoveg: FELMERES_DIJ },
      FELMERES_MINTA,
    ],
    gomb: 'Request a quote',
  },
  {
    id: 'egyedi',
    cim: 'Custom web solution',
    blokkok: [
      {
        tipus: 'p',
        szoveg:
          'If your ordering or quoting needs calculation, status tracking or an interface of its own, or you want to simplify an internal record, I build a custom web solution. Where a ready, reliable solution already exists, I build on it and do not write everything from scratch. Describe briefly how it works now. I look it over, and we talk. After the paid Technical assessment I send a written quote with the exact contents, the price and the expected duration. For a bigger job, a smaller but already usable version comes first.',
      },
      { tipus: 'dij', szoveg: FELMERES_DIJ },
      FELMERES_MINTA,
    ],
    gomb: 'Request a quote',
  },
  {
    id: 'uzemeltetes',
    cim: 'Hosting and operation',
    ar: '{ar:hosting} per month',
    blokkok: [
      {
        tipus: 'p',
        szoveg:
          'If you do not want to deal with hosting and technical details, I take over running the site. This is an optional add-on to the web packages.',
      },
      { tipus: 'ul', elemek: ['hosting and a secure (https) connection', 'regular backups', 'monitoring, and a fix if the site goes down'] },
    ],
    alsorok: [
      {
        cim: 'Hosting and operation with edits',
        ar: '{ar:hostingWithEdits} per month',
        blokkok: [
          {
            tipus: 'ul',
            elemek: [
              'everything included in hosting and operation',
              'up to half an hour of small edits a month, for example changing a price, opening hours, text or an image',
            ],
          },
        ],
      },
    ],
    zaro: [{ tipus: 'p', szoveg: 'The domain fee is not included in any package.' }],
    gomb: 'Request hosting',
  },
]

// The opening of the message on the new cards: the same greeting as the works page (MUNKAIM_KAPCSOLAT); the subject is the card title with an "Enquiry: " prefix.
const LEVEL_TORZS = 'Hello,\n\nI am writing about:\n\nHow it works now:\n\nOur company and website:\n'

export function szolgaltatasLevel(cim: string): Level {
  return { targy: `Enquiry: ${cim}`, torzs: LEVEL_TORZS }
}

export const CSOMAGOK_KAPCSOLAT: Iker<typeof HU.CSOMAGOK_KAPCSOLAT> = {
  cim: 'What should I write in the first message?',
  szoveg: 'Describe how you work now, what is difficult, and what result you would like.',
  targy: 'Enquiry',
}
