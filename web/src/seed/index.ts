/**
 * Seeds the CMS with the Home page content from the HTML prototype.
 * Safe to run again: existing records are updated, not duplicated.
 *
 *   npm run seed
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { getPayload, type Payload } from 'payload'

import config from '../payload.config'
import type { Page } from '../payload-types'
import { docBody, paragraphs, richParagraph } from './lexical'

const dirname = path.dirname(fileURLToPath(import.meta.url))
/** The prototype's asset folder (repo root /assets): photos and logos in images/, films in video/. */
const ASSETS = path.resolve(dirname, '../../../assets')
const assetPath = (file: string) => path.join(ASSETS, file.endsWith('.mp4') ? 'video' : 'images', file)
const context = { disableRevalidate: true }

/** `as`: store a copy under another file name (e.g. the same photo with its own focal point for one page). */
type MediaSeed = { file: string; alt?: string; focalX?: number; focalY?: number; as?: string }

async function upsertMedia(payload: Payload, { file, alt = '', focalX, focalY, as }: MediaSeed) {
  const existing = await payload.find({
    collection: 'media',
    where: { filename: { equals: as ?? path.basename(file) } },
    limit: 1,
    depth: 0,
  })
  const found = existing.docs[0]
  if (found) {
    // fill in alt text added to the seed later, without overwriting an editor's own
    if (alt && !found.alt) await payload.update({ collection: 'media', id: found.id, data: { alt }, context })
    return found.id
  }
  const doc = await payload.create({
    collection: 'media',
    data: { alt, ...(focalX != null ? { focalX, focalY } : {}) },
    ...(as
      ? {
          file: {
            data: fs.readFileSync(assetPath(file)),
            mimetype: file.endsWith('.webp') ? 'image/webp' : 'image/jpeg',
            name: as,
            size: fs.statSync(assetPath(file)).size,
          },
        }
      : { filePath: assetPath(file) }),
    context,
  })
  payload.logger.info(`  media: ${as ?? file}`)
  return doc.id
}

async function upsert<C extends 'partners' | 'case-studies' | 'pages' | 'team-members' | 'roles'>(
  payload: Payload,
  collection: C,
  where: Record<string, { equals: unknown }>,
  data: Record<string, unknown>,
) {
  const existing = await payload.find({ collection, where, limit: 1, depth: 0, draft: true })
  const args = { collection, data, context, depth: 0, draft: false } as never
  const doc = existing.docs[0]
    ? await payload.update({ ...(args as object), id: existing.docs[0].id } as never)
    : await payload.create(args)
  return (doc as { id: number }).id
}

async function upsertUser(payload: Payload, email: string | undefined, password: string | undefined, role: 'admin' | 'editor') {
  if (!email || !password) return
  const existing = await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1 })
  if (existing.docs[0]) return
  await payload.create({ collection: 'users', data: { email, password, role, name: role === 'admin' ? process.env.SEED_ADMIN_NAME || 'Admin' : 'Editor' } })
  payload.logger.info(`  user: ${email} (${role})`)
}

async function seed() {
  const payload = await getPayload({ config })
  payload.logger.info('Seeding…')

  await upsertUser(payload, process.env.SEED_ADMIN_EMAIL, process.env.SEED_ADMIN_PASSWORD, 'admin')
  await upsertUser(payload, process.env.SEED_EDITOR_EMAIL, process.env.SEED_EDITOR_PASSWORD, 'editor')

  // ---------- media ----------
  const m = {
    poster: await upsertMedia(payload, { file: 'hero-poster.webp', alt: 'PLG Acachet showreel' }),
    reel: await upsertMedia(payload, { file: 'hero-reel-960.mp4', alt: 'PLG Acachet showreel' }),
    intro: await upsertMedia(payload, { file: 'intro-media.webp', alt: 'PLG programme photograph' }),
    serviceCard: await upsertMedia(payload, { file: 'service-card.webp' }),
    bridge: await upsertMedia(payload, { file: 'bridge.webp', alt: 'UAE skyline programme' }),
    mujtamae: await upsertMedia(payload, { file: 'mujtamae.webp', alt: 'Mujtamae analytics' }),
    stat1: await upsertMedia(payload, { file: 'stat-1.webp' }),
    stat2: await upsertMedia(payload, { file: 'stat-2.webp', alt: 'Athlete in helmet, Mujtamae analytics' }),
    stat3: await upsertMedia(payload, { file: 'stat-3.webp' }),
    stat4: await upsertMedia(payload, { file: 'stat-4.webp' }),
    workUci: await upsertMedia(payload, { file: 'work-uci.webp', alt: 'UCI Cycling Esports World Championships' }),
    contactBg: await upsertMedia(payload, { file: 'contact-bg.webp' }),
    og: await upsertMedia(payload, { file: 'og-image.jpg', alt: 'PLG Acachet' }),
  }

  // Home's own photos (prototype update of 2026-11-20); the older files above stay in use on the other pages
  const hm = {
    poster: await upsertMedia(payload, { file: 'home-hero-poster.webp', alt: 'PLG Acachet showreel' }),
    reel: await upsertMedia(payload, { file: 'home-hero.mp4', alt: 'PLG Acachet showreel' }),
    whoWeAre: await upsertMedia(payload, { file: 'home-who-we-are.webp', alt: 'Esports arena during a live PLG event' }),
    svcStrategy: await upsertMedia(payload, { file: 'home-svc-strategy.webp' }),
    svcEvents: await upsertMedia(payload, { file: 'home-svc-events.webp' }),
    svcMedia: await upsertMedia(payload, { file: 'home-svc-media.webp' }),
    svcCreative: await upsertMedia(payload, { file: 'home-svc-creative.webp' }),
    bridge: await upsertMedia(payload, { file: 'home-bridge.webp', alt: 'Broadcast camera at a live event' }),
    mujtamae: await upsertMedia(payload, { file: 'home-mujtamae.webp', alt: 'Esports athlete competing' }),
    stat1: await upsertMedia(payload, { file: 'home-stat-1.webp' }),
    stat2: await upsertMedia(payload, { file: 'home-stat-2.webp' }),
    stat3: await upsertMedia(payload, { file: 'home-stat-3.webp' }),
    stat4: await upsertMedia(payload, { file: 'home-stat-4.webp', focalX: 50, focalY: 52 }),
    workUci: await upsertMedia(payload, { file: 'home-work-uci.webp', alt: 'UCI Cycling Esports World Championships' }),
    workGotf: await upsertMedia(payload, { file: 'home-work-gotf.webp', alt: 'Games of the Future 2025' }),
    workCod: await upsertMedia(payload, { file: 'home-work-cod.webp', alt: 'Call of Duty launch event' }),
    workEa: await upsertMedia(payload, { file: 'home-work-ea.webp', alt: 'EA Sports FIFA World Cup launch' }),
    workKfc: await upsertMedia(payload, { file: 'home-work-kfc.webp', alt: 'KFC gaming platform' }),
  }

  // ---------- partner logos (assets/clients; heights per logo from the prototype, sized by optical area) ----------
  const partners: [string, string, number, number][] = [
    ['Activision Blizzard', 'activision-blizzard.webp', 52, 28],
    ['Aspire', 'aspire.webp', 31.0, 15.5],
    ['Bandai Namco', 'bandai-namco.webp', 52, 26.3],
    ['Bethesda Game Studios', 'bethesda.webp', 49.4, 24.7],
    ['Cadillac', 'cadillac.webp', 46.0, 23.0],
    ['Call of Duty', 'call-of-duty.webp', 30.1, 15.1],
    ['Clear', 'clear.webp', 40.3, 20.2],
    ['DEF', 'def.webp', 39.7, 19.9],
    ['Dell', 'dell.webp', 52, 28],
    ["Domino's", 'dominos.webp', 52, 28],
    ['Dubai Economy and Tourism', 'dubai-economy-tourism.webp', 52, 28],
    ['EA', 'ea.webp', 52, 28],
    ['Epic Games', 'epic-games.webp', 52, 28],
    ['Gamers8', 'gamers8.webp', 26.1, 13.0],
    ['Garena', 'garena.webp', 35.1, 17.6],
    ['HP', 'hp.webp', 52, 28],
    ['Huawei', 'huawei.webp', 52, 28],
    ['KFC', 'kfc.webp', 40.3, 20.1],
    ['Logitech', 'logitech.webp', 39.4, 19.7],
    ["L'Oréal", 'loreal.webp', 30.7, 15.3],
    ['Michelin', 'michelin.webp', 48.2, 24.1],
    ['Microsoft', 'microsoft.webp', 33.3, 16.7],
    ['Microsoft Studios', 'microsoft-studios.webp', 52, 28.0],
    ['MyWhoosh', 'mywhoosh.webp', 46.1, 23.1],
    ['NIVEA', 'nivea.webp', 52, 28],
    ['NVIDIA', 'nvidia.webp', 52, 28],
    ['Pizza Hut', 'pizza-hut.webp', 52, 28],
    ['PlayStation', 'playstation.webp', 29.3, 14.7],
    ['Razer', 'razer.webp', 34.1, 17.1],
    ['Red Bull', 'red-bull.webp', 52, 28],
    ['Riot Games', 'riot-games.webp', 40.7, 20.3],
    ['Sadia', 'sadia.webp', 51.1, 25.6],
    ['Samsung', 'samsung.webp', 27.6, 13.8],
    ['Saudi', 'saudi.webp', 52, 26.7],
    ['Sony', 'sony.webp', 30.1, 15.1],
    ['stc', 'stc.webp', 51.0, 25.5],
    ['Subway', 'subway.webp', 31.7, 15.8],
    ['Take-Two', 'take-two.webp', 52, 28],
    ['Tencent', 'tencent.webp', 29.7, 14.8],
    ['Games of the Future', 'games-of-the-future.webp', 45.6, 22.8],
  ]
  for (const [i, [name, file, height, mobileHeight]] of partners.entries()) {
    const logo = await upsertMedia(payload, { file: `clients/${file}`, alt: name })
    await upsert(payload, 'partners', { name: { equals: name } }, { name, logo, height, mobileHeight, sortOrder: i })
  }
  // partners no longer in the prototype's list (the first six SVG logos) are removed
  await payload.delete({ collection: 'partners', where: { name: { not_in: partners.map(([name]) => name) } }, context })
  payload.logger.info('  partner logos')

  // ---------- case studies (content from the PLG Acachet Project Book, as in the prototype) ----------
  // [square brackets] = still to be confirmed by PLG (shown highlighted)
  const cm = {
    servicesHero: await upsertMedia(payload, { file: 'services-hero.webp' }),
  }
  // About's own photos, and the "More about us" tile photos shared by About, Our Story, The Team and Join Us
  const ap = {
    hero: await upsertMedia(payload, { file: 'about-hero-court.webp' }),
    relationships: await upsertMedia(payload, {
      file: 'about-relationships-handshake.webp',
      alt: 'Two people shaking hands, one in a suit and one in a kandura',
    }),
    delivery: await upsertMedia(payload, {
      file: 'about-proof-arena.webp',
      alt: 'Packed crowd watching a phygital drone race in a neon-lit arena',
    }),
    proof: await upsertMedia(payload, {
      file: 'about-delivery-desk.webp',
      alt: 'Editor at a production desk with live event footage and analytics on screen',
    }),
    // the Home photo with its own crop
    mujtamae: await upsertMedia(payload, {
      file: 'home-mujtamae.webp',
      as: 'home-mujtamae-about.webp',
      alt: 'Esports cyclist racing on a smart trainer',
      focalX: 70,
      focalY: 30,
    }),
    uae: await upsertMedia(payload, { file: 'about-uae.webp' }),
  }
  const tile = {
    story: await upsertMedia(payload, { file: 'about-our-story.webp' }),
    team: await upsertMedia(payload, { file: 'about-the-team.webp' }),
    join: await upsertMedia(payload, { file: 'about-join-us.webp' }),
  }
  // each case study's own photos (assets/case-*): banner, five gallery shots (in the prototype's order) and the still.
  // [x, y] = the prototype's object-position, kept as the photo's focal point (Payload treats 0 as unset: use 0.1)
  const photo = (file: string, alt: string, focal?: [number, number], as?: string) =>
    upsertMedia(payload, { file, alt, as, ...(focal ? { focalX: focal[0], focalY: focal[1] } : {}) })
  const galleryOf = async (prefix: string, order: string[], alt: string, focal: Record<string, [number, number]> = {}) => {
    const ids: number[] = []
    for (const shot of order) ids.push(await photo(`case-${prefix}-${shot}.webp`, alt, focal[shot]))
    return ids
  }
  // a case study's own film (it also plays on the tile) and the film's cover picture
  const filmOf = async (prefix: string, alt: string) => ({
    video: await upsertMedia(payload, { file: `case-${prefix}-film.mp4`, alt }),
    filmPoster: await photo(`case-${prefix}-film-poster.webp`, alt),
  })
  const own = {
    uci: {
      image: await photo('uci-thumb-poster.webp', 'UCI Cycling Esports World Championships'),
      video: await upsertMedia(payload, { file: 'uci-thumb.mp4', alt: 'UCI Cycling Esports World Championships' }),
      heroImage: await photo('case-uci-hero.webp', 'UCI Cycling Esports World Championships'),
      gallery: await galleryOf('uci', ['g1', 'g2', 'wide', 'g3', 'g4'], 'UCI Cycling Esports World Championships'),
    },
    cod: {
      ...(await filmOf('cod', 'Call of Duty')),
      heroImage: await photo('case-cod-hero.webp', 'Call of Duty', [50, 60]),
      gallery: await galleryOf('cod', ['g2', 'g3', 'wide', 'g1', 'g4'], 'Call of Duty'),
    },
    ea: {
      ...(await filmOf('ea', 'EA Sports FIFA World Cup launch')),
      image: await photo('case-ea-card.webp', 'EA Sports FIFA World Cup launch', [50, 30]),
      heroImage: await photo('case-ea-hero.webp', 'EA Sports FIFA World Cup launch', [50, 40]),
      gallery: await galleryOf('ea', ['g4', 'g2', 'wide', 'g1', 'g3'], 'EA Sports FIFA World Cup launch', { g3: [38, 50] }),
      still: await photo('case-ea-still.webp', 'EA Sports FIFA World Cup launch'),
    },
    gotf: {
      // the same photo: 68/50 on the tile, 68/55 in the banner, so the banner gets its own copy
      image: await photo('case-gotf-hero2.webp', 'Games of the Future 2025', [68, 50]),
      heroImage: await photo('case-gotf-hero2.webp', 'Games of the Future 2025', [68, 55], 'case-gotf-hero2-banner.webp'),
      gallery: await galleryOf('gotf', ['g1', 'g2', 'wide', 'g3', 'g4'], 'Games of the Future 2025'),
      still: await photo('case-gotf-still.webp', 'Games of the Future 2025'),
    },
    // rendered placeholders until PLG supplies real photos (docs/backlog-g42-visuals.md)
    g42: {
      image: await photo('case-g42-card.webp', 'G42 phygital sports programme', [50, 40]),
      heroImage: await photo('case-g42-hero.webp', 'G42 phygital sports programme', [50, 45]),
      gallery: await galleryOf('g42', ['g1', 'g2', 'wide', 'g3', 'g4'], 'G42 phygital sports programme'),
      still: await photo('case-g42-still.webp', 'G42 phygital sports programme'),
      filmPoster: await photo('case-g42-poster.webp', 'G42 phygital sports programme'),
    },
    kfc: {
      ...(await filmOf('kfc', 'KFC gaming platform')),
      image: await photo('case-kfc-card.webp', 'KFC gaming platform'),
      heroImage: await photo('case-kfc-hero.webp', 'KFC gaming platform', [62, 50]),
      gallery: await galleryOf('kfc', ['g2', 'g1', 'wide', 'g3', 'g4'], 'KFC gaming platform', { wide: [0.1, 50] }),
      still: await photo('case-kfc-still.webp', 'KFC gaming platform'),
    },
    pizzaHut: {
      ...(await filmOf('pizzahut', 'Pizza Hut Gaming')),
      image: await photo('case-pizzahut-card.webp', 'Pizza Hut Gaming'),
      heroImage: await photo('case-pizzahut-hero.webp', 'Pizza Hut Gaming', [78, 50]),
      gallery: await galleryOf('pizzahut', ['g1', 'g2', 'wide', 'g3', 'g4'], 'Pizza Hut Gaming'),
      still: await photo('case-pizzahut-still.webp', 'Pizza Hut Gaming'),
    },
    redBull: {
      image: await photo('case-redbull-card.webp', 'Red Bull athletes workshop'),
      heroImage: await photo('case-redbull-hero.webp', 'Red Bull athletes workshop', [62, 50]),
      gallery: await galleryOf('redbull', ['g1', 'g2', 'wide', 'g3', 'g4'], 'Red Bull athletes workshop'),
      still: await photo('case-redbull-still.webp', 'Red Bull athletes workshop'),
    },
  }
  // gallery and media stills: the prototype picks neutral library shots per case study, never another client's
  const lib = [cm.servicesHero, m.stat1, m.stat4, m.intro, m.poster, m.contactBg]
  const shotsFor = (k: number) => [0, 1, 2, 3].map((j) => lib[(k * 4 + j) % lib.length])
  const stillFor = (k: number) => lib.find((f) => !shotsFor(k).includes(f))
  type CaseSeed = {
    slug: string
    title: string
    cardTitle?: string
    summary: string
    client: string
    services: string[]
    image: number
    video?: number
    /** the film's cover picture, or the picture shown when there is no film */
    filmPoster?: number
    autoplayClip?: boolean
    heroImage?: number
    /** the case's own five photos; without them, four library shots follow the key visual */
    gallery?: number[]
    still?: number
    wide?: boolean
    keyVisualPending?: boolean
    market: string
    year: string
    brief: string[]
    approach: string[]
    results: [string, string][]
    points?: string[]
    metaDescription: string
  }
  const caseSeeds: CaseSeed[] = [
    {
      slug: 'uci-cycling-esports-world-championships',
      title: 'UCI Cycling Esports World Championships 2024 & 2025',
      cardTitle: 'UCI Cycling Esports World Championships',
      summary: 'Two editions of cycling’s official virtual world championships, delivered end to end in Abu Dhabi for MyWhoosh.',
      client: 'MyWhoosh',
      services: ['events', 'media'],
      ...own.uci,
      autoplayClip: true,
      wide: true,
      market: 'Abu Dhabi, UAE',
      year: '2024 & 2025',
      brief: ['MyWhoosh needed one partner to take the World Championships from plan to live broadcast. That meant event strategy, athlete and team logistics, stage design and build, and a broadcast feed distributed worldwide.'],
      approach: ['We designed and ran a turnkey delivery model for both the 2024 and 2025 editions. Forty of the world’s best male and female virtual cyclists raced live on stage in Abu Dhabi, with the 2025 final at Space42 Arena. Our broadcast team took every race to audiences around the world in English and Arabic.'],
      results: [
        ['2', 'Editions delivered: rebooked two years running, 2024 and 2025'],
        ['40', 'Elite riders from 12 countries, racing live on stage'],
        ['1,000', 'Spectators in the venue'],
      ],
      points: ['Broadcast live worldwide in English and Arabic'],
      metaDescription: 'PLG Acachet delivered the UCI Cycling Esports World Championships in Abu Dhabi for MyWhoosh in 2024 and 2025: 40 elite riders, 12 nations, live global broadcast.',
    },
    {
      slug: 'call-of-duty',
      title: 'Call of Duty',
      summary: 'A long-standing partnership with Activision, launching multiple Call of Duty titles in the region.',
      client: 'Activision',
      services: ['events', 'media', 'creative'],
      image: hm.workCod,
      ...own.cod,
      market: 'Middle East',
      year: 'Multi-year partnership',
      brief: ['From events to launch trailer concepts and everything in between, each brief challenged us to build a launch plan that maximised the hype around that year’s new Call of Duty title.'],
      approach: ['We conceptualised and executed many different ideas: live-action local launch trailers, events, broadcasts, influencer challenges and a rooftop showdown. Our approach was always to stay true to the theme of the year, the story and the modes available at launch, promoting the game to lapsed and new players alike.'],
      results: [
        ['4', 'Events delivered'],
        ['3', 'Live-action launch trailers'],
        ['34', 'Influencers activated'],
        ['1st', 'And only local launch trailer featured on the global Call of Duty social pages'],
      ],
      metaDescription: 'PLG Acachet delivered multiple projects for Call of Duty, including events, live-action trailers and livestream broadcasts: 2 titles, 4 events, 3 trailers.',
    },
    {
      slug: 'ea-sports-fifa-world-cup',
      title: 'EA Sports',
      summary: 'Delivering the EA Sports FIFA World Cup 2022 in-game DLC launch event.',
      client: 'EA Sports',
      services: ['events', 'media'],
      ...own.ea,
      market: 'Dubai, UAE',
      year: '2022',
      brief: ['EA Sports partnered with us to deliver a launch event, coinciding with the 2022 FIFA World Cup in Qatar, to promote the new FIFA World Cup Qatar game mode in FIFA 23. Our scope covered event delivery, influencer management, show management, security, talent management, and content capture and distribution.'],
      approach: ['We designed, planned and delivered an end-to-end solution to bring the brief to life, partnering with Ballers, a local sports venue in the heart of Downtown Dubai with the Burj Khalifa as a backdrop. Hosted by Kris Fade and featuring EA Sports’ key local partners such as PlayStation and 5Pillars, it became one of EA Sports’ most successful events in the region.'],
      results: [
        ['4,000', 'Attendees'],
        ['4', 'Influencers'],
        ['4', 'Ex-pro footballers'],
      ],
      metaDescription: 'PLG Acachet delivered one of EA Sports’ most successful events in the region, launching the 2022 FIFA World Cup Qatar game mode in FIFA 23.',
    },
    {
      slug: 'games-of-the-future-2025',
      title: 'Games of the Future 2025',
      summary: 'Delivering the world’s largest phygital sports event in Abu Dhabi.',
      client: 'Phygital International, ASPIRE & Ethara',
      services: ['strategy', 'events', 'media'],
      ...own.gotf,
      wide: true,
      market: 'Abu Dhabi, UAE',
      year: '2025',
      brief: ['Phygital International, ASPIRE and Ethara brought us in to deliver the Games of the Future Abu Dhabi 2025. Our scope covered event delivery, sponsorship advisory and brokerage, the broadcast solution, and global media strategy and distribution.'],
      approach: ['We shaped the programme of phygital disciplines, where athletes play each sport digitally and then physically. We also built the live broadcast operation and distributed content to audiences worldwide. Over six days, ADNEC Centre Abu Dhabi became a purpose-built arena for the first Games of the Future held in the Middle East.'],
      results: [
        ['15,000', 'Attendees across six days'],
        ['300', 'Professional teams'],
        ['9.1B', 'Impressions across 27 broadcast markets'],
      ],
      metaDescription: 'How PLG Acachet delivered the Games of the Future Abu Dhabi 2025: six days of phygital sport at ADNEC, 15,000 attendees, 300 teams and a global broadcast.',
    },
    {
      slug: 'g42-phygital-sports-programme',
      title: 'G42 Phygital Sports Programme',
      summary: 'A corporate phygital sports programme for 500 G42 employees at 321 Sports, Abu Dhabi.',
      client: 'G42, with Modon Holdings',
      services: ['strategy', 'events'],
      ...own.g42,
      market: 'Abu Dhabi, UAE',
      year: '[To confirm]',
      brief: ['G42 wanted a large-scale sports programme for its workforce. Working with Modon Holdings through a joint venture, we designed and delivered it, from strategy through to event day.'],
      approach: ['We built the full participant journey, starting with a registration platform where employees chose their sports and entered teams. At 321 Sports on Hudayriyat Island, they competed across seven disciplines combining physical and digital play: football, cricket, badminton, padel, HIIT, virtual cycling and sim racing.'],
      results: [
        ['500', 'Employees competing'],
        ['7', 'Phygital sports'],
        ['1', 'Day of competition at 321 Sports'],
      ],
      metaDescription: 'How PLG Acachet and Modon Holdings delivered G42’s phygital sports programme: 500 employees, 7 sports, 1 day of competition at 321 Sports, Hudayriyat Island, Abu Dhabi.',
    },
    {
      slug: 'kfc',
      title: 'KFC',
      summary: 'We built KFC’s gaming platform in Saudi Arabia and brokered its three-year strategic partnership with the Saudi Esports Federation and Esports World Cup.',
      client: 'KFC',
      services: ['strategy', 'media'],
      ...own.kfc,
      market: 'Saudi Arabia',
      year: '[2023–2026]',
      brief: ['KFC asked us to build a sponsorship programme that would put the brand at the centre of Saudi Arabia’s Gen Z gaming audience.'],
      approach: [
        'We developed Play KFC, KFC’s gaming platform in the Kingdom, and brokered a three-way partnership with the Saudi Esports Federation (SEF) and the Esports World Cup (EWC). The deal made KFC a Strategic Partner across SEF’s youth development programmes and the EWC’s esports and music properties, reaching male and female Saudi gamers alike.',
        'At the heart of the platform is The Original Gamechangers, our programme for Saudi women gamers. It gives female players a dedicated league, a route to register and compete, and a clear pathway from discovery to professional esports.',
      ],
      results: [
        ['5,000+', 'Saudi gamers discovered and given a pathway into competitive esports'],
        ['3', 'Year strategic partnership [2023–2026]'],
        ['1', 'Exclusive QSR category partner across SEF and EWC properties'],
      ],
      metaDescription: 'How PLG Acachet built Play KFC and The Original Gamechangers, brokering KFC’s exclusive partnership with the Saudi Esports Federation and Esports World Cup.',
    },
    {
      slug: 'pizza-hut',
      title: 'Pizza Hut',
      summary: 'We built Pizza Hut’s gaming ecosystem across the Middle East, unlocking a new audience for the brand.',
      client: 'Pizza Hut',
      services: ['strategy', 'media', 'creative'],
      ...own.pizzaHut,
      market: 'Middle East',
      year: '[To confirm]',
      brief: ['Audience insight showed that Pizza Hut was struggling to reach Gen Z and Gen Alpha through its regular marketing channels, leaving the brand with low equity among younger audiences.'],
      approach: [
        'We proposed a gaming-focused marketing strategy targeting Gen Z and Gen Alpha, secured a three-year partnership, and created and launched the Pizza Hut gaming ecosystem.',
        'The Pizza Hut Gaming initiative brought an almost immediate lift in brand awareness, equity and conversion with the target audience, taking aided brand awareness above McDonald’s in the Middle East. With value at the core, the ecosystem delivered a 441% ROI and a ROAS of $14.5.',
      ],
      results: [
        ['441%', 'ROI'],
        ['$14.5', 'ROAS'],
        ['$1.7', 'CPM'],
        ['200K', 'Followers across dedicated social channels'],
      ],
      metaDescription: 'PLG Acachet built the Pizza Hut Gaming ecosystem across social, digital and influencer marketing, delivering a 441% ROI through gaming initiatives designed for Gen Z and Gen Alpha.',
    },
    {
      slug: 'red-bull',
      title: 'Red Bull',
      summary: 'A three-day workshop and retreat for Red Bull’s top 100 global e-athletes.',
      client: 'Red Bull',
      services: ['events'],
      ...own.redBull,
      market: 'Dubai, UAE',
      year: '[To confirm]',
      brief: ['Red Bull tasked us with planning and executing a three-day workshop for its top global esports and gaming talent, balancing work and play in equal measure and delivering a truly local experience with a global feel, in true Dubai fashion.'],
      approach: [
        'We planned the three-day itinerary and managed everything: travel and logistics, venue selection, entertainment curation, workshop and talent management, and every technical element.',
        'Leading Red Bull athletes including Max Verstappen, Seth Quintero and Luke Czepiela joined to talk with the e-athletes, share insights and play a few games. Beyond the workshops, the athletes enjoyed uniquely local experiences: a desert safari, dune bashing in racing buggies, dinner in the desert and a yacht party to close.',
      ],
      results: [
        ['100', 'Red Bull athletes'],
        ['8', 'Workshops'],
        ['4', 'Local experiences'],
        ['1', 'Max Verstappen'],
      ],
      metaDescription: 'PLG Acachet planned and delivered a three-day workshop for 100 global Red Bull athletes, with entertainment, workshops and sessions from Max Verstappen, Seth Quintero and Red Bull staff.',
    },
  ]
  const caseIds: Record<string, number> = {}
  for (const [k, c] of caseSeeds.entries()) {
    caseIds[c.slug] = await upsert(payload, 'case-studies', { slug: { equals: c.slug } }, {
      slug: c.slug,
      title: c.title,
      cardTitle: c.cardTitle ?? null,
      summary: c.summary,
      client: c.client,
      services: c.services,
      image: c.image,
      video: c.video ?? null,
      autoplayClip: Boolean(c.autoplayClip),
      heroImage: c.heroImage ?? null,
      wide: Boolean(c.wide),
      keyVisualPending: Boolean(c.keyVisualPending),
      market: c.market,
      year: c.year,
      brief: c.brief.join('\n\n'),
      approach: c.approach.join('\n\n'),
      results: c.results.map(([value, label]) => ({ value, label })),
      points: (c.points ?? []).map((text) => ({ text })),
      gallery: (c.gallery ?? shotsFor(k)).map((image) => ({ image })),
      still: c.still ?? stillFor(k),
      stillCaption: 'On the ground',
      // the film is the case's own clip; without one a picture takes its place
      film: c.video ?? null,
      filmCaption: 'Programme film',
      filmPoster: c.filmPoster ?? null,
      metaDescription: c.metaDescription,
      sortOrder: k,
    })
  }
  const caseStudies = {
    uci: caseIds['uci-cycling-esports-world-championships'],
    gotf: caseIds['games-of-the-future-2025'],
    cod: caseIds['call-of-duty'],
    ea: caseIds['ea-sports-fifa-world-cup'],
    kfc: caseIds['kfc'],
  }
  payload.logger.info('  case studies')

  // ---------- pages the Home page links to (sections are added in later steps) ----------
  const page = async (slug: string, title: string, data: Partial<Page> = {}) =>
    upsert(payload, 'pages', { slug: { equals: slug } }, { slug, title, _status: 'published', ...data })
  const about = await page('about', 'About Us', {
    meta: { description: 'PLG Acachet combines a UAE relationship network, brand activation and media production, and sports analytics, organised around one objective: commercial return.' },
  })
  const services = await page('services', 'Services', {
    meta: { description: 'Four services, one commercial focus: commercial value for the property, and measurable return for the partner.' },
  })
  const ourWork = await page('our-work', 'Our Work', {
    meta: { description: 'Selected work: programmes for rights holders and brands, each measured against commercial objectives.' },
  })
  const contact = await page('contact', 'Contact', {
    meta: { description: 'What should sport do next? Tell PLG Acachet the ambition: a market to enter, a property to take global, an asset to commercialise.' },
  })
  // About's sub-pages (built in the next steps; empty for now so menus and tiles link somewhere)
  const ourStory = await page('our-story', 'Our Story', {
    parent: about,
    meta: { description: 'How PLG Acachet got here: three businesses, one commercial focus.' },
  })
  const team = await page('team', 'The Team', {
    parent: about,
    meta: { description: 'The people behind PLG Acachet’s commercial, delivery and analytics work.' },
  })
  const join = await page('join', 'Join Us', {
    parent: about,
    meta: { description: 'Careers at PLG Acachet: commercial judgement and delivery discipline.' },
  })
  const legal = await page('legal', 'Legal')
  const terms = await page('terms', 'Terms & Conditions', { parent: legal })
  const privacy = await page('privacy-policy', 'Privacy Policy', { parent: legal })
  const cookies = await page('cookies', 'Cookies', { parent: legal })
  payload.logger.info('  placeholder pages')

  // ---------- Home ----------
  const toPage = (p: number, label: string, section?: string, appearance: 'primary' | 'ghost' = 'primary') => ({
    label,
    appearance,
    type: 'page',
    page: p,
    ...(section ? { section } : {}),
  })

  const layout = [
    {
      blockType: 'hero',
      blockName: 'Showreel banner',
      variant: 'showreel',
      title: 'Turning sports IP into commercial value.',
      lede: 'PLG Acachet is a sports, phygital and media consultancy. For rights holders, we commercialise IP through sponsorship sales. For brands, we broker the right deal and activate around it — in the UAE and across global markets.',
      links: [
        { label: 'Start a conversation', appearance: 'primary', type: 'section', section: 'contact' },
        toPage(ourWork, 'See our work', undefined, 'ghost'),
      ],
      video: hm.reel,
      poster: hm.poster,
      showScrollCue: true,
    },
    {
      blockType: 'mediaText',
      blockName: 'Who we are',
      variant: 'fade',
      anchorId: 'about',
      eyebrow: 'Who we are',
      title: 'Maximizing Brand &\nSponsorship Value',
      gradientTitle: true,
      body: paragraphs(
        'We advise rights holders and brands on how sport, phygital and media properties create value. Then we take that strategy to market: selling sponsorship, activating the brand around the deal and measuring the result.',
        'Our work is built on relationships in the UAE and extends to markets worldwide.',
      ),
      showButton: true,
      link: toPage(about, 'Learn more'),
      image: hm.whoWeAre,
      imagePosition: 'right',
      fadeImageEdge: true,
    },
    {
      blockType: 'cardCarousel',
      blockName: 'What we do',
      anchorId: 'services',
      theme: 'light',
      eyebrow: 'What we do',
      title: 'Ideas with purpose.',
      cardStyle: 'service',
      cards: [
        ['Strategy & Consulting', 'Sponsorship sales, partnerships, media rights and IP commercialisation for rights holders.', 'strategy', hm.svcStrategy],
        ['Events & Activations', 'Partnerships, brand activations and events that deliver visible value to partners.', 'events', hm.svcEvents],
        ['Media', 'Creative influencer programmes, delivered through our proprietary FUZE platform and built to deliver tangible results.', 'media', hm.svcMedia],
        ['Creative', 'Design and creative direction for properties and their partners.', 'creative', hm.svcCreative],
      ].map(([title, text, section, image]) => ({
        title,
        text,
        image,
        hasLink: true,
        link: { type: 'page', page: services, section },
      })),
    },
    {
      blockType: 'stackedPanels',
      blockName: 'Global Bridge / Mujtamae',
      anchorId: 'stack',
      panels: [
        {
          eyebrow: 'The Global Bridge',
          title: 'UAE to the world. World to the UAE.',
          gradientTitle: true,
          text: 'For rights holders, we take sponsorship to brands in the UAE and in international markets. For international brands, we provide a route into the UAE through established relationships. One consultancy, working in both directions.',
          image: hm.bridge,
          showButton: true,
          link: toPage(about, 'Learn more', 'uae'),
        },
        {
          eyebrow: 'Mujtamae',
          title: 'Every programme, measured.',
          gradientTitle: true,
          text: 'Mujtamae is our sports analytics platform, bringing together sports communities and full-spectrum sports analytics. It informs how we price and structure a partnership, and measures the return once it runs.',
          image: hm.mujtamae,
          showButton: true,
          link: toPage(about, 'How Mujtamae Fits', 'mujtamae'),
        },
      ],
    },
    {
      blockType: 'statsCarousel',
      blockName: 'Key numbers',
      anchorId: 'stats',
      autoplaySeconds: 4.5,
      stats: [
        { value: 13, label: 'years in market', image: hm.stat1 },
        { value: 100, suffix: '+', label: 'Programmes delivered', image: hm.stat2 },
        { value: 50, suffix: '+', label: 'Partners', image: hm.stat3 },
        { value: 20, label: 'Markets reach', image: hm.stat4 },
      ],
    },
    { blockType: 'logoMarquee', blockName: 'Partner logos' },
    {
      blockType: 'caseStudyGallery',
      blockName: 'Case studies',
      anchorId: 'work',
      eyebrow: 'Case Studies',
      title: 'Creative work. Meaningful results.',
      items: [
        // Home has its own photo for each tile (the case studies use Our Work's)
        { caseStudy: caseStudies.uci, image: hm.workUci },
        { caseStudy: caseStudies.gotf, image: hm.workGotf },
        { caseStudy: caseStudies.cod, fullWidth: true },
        { caseStudy: caseStudies.ea, image: hm.workEa },
        { caseStudy: caseStudies.kfc, image: hm.workKfc },
      ],
      showButton: true,
      link: toPage(ourWork, 'See our work'),
    },
    {
      blockType: 'statement',
      blockName: 'Brand statement',
      anchorId: 'statement',
      text: 'Programmes delivered for rights holders and brands, each measured against commercial objectives.',
      animation: 'scrollReveal',
      showBrandMarks: true,
    },
    {
      blockType: 'form',
      blockName: 'Contact form',
      anchorId: 'contact',
      formType: 'enquiry',
      eyebrow: 'Let’s Work Together',
      title: 'Your Next move\nStart here',
      lede: 'A rights holder with IP to commercialise. A brand looking for the right property. Tell us what you’re working on.',
      backgroundImage: m.contactBg,
      submitLabel: 'Talk to Us',
      successMessage: 'Thanks — we’ll be in touch shortly.',
    },
  ]

  await page('home', 'Home', {
    layout: layout as Page['layout'],
    meta: {
      title: 'Sports, phygital and media consultancy | PLG Acachet',
      description:
        'PLG Acachet is a sports, phygital and media consultancy, commercialising sports IP for rights holders and brokering the right deal for brands, in the UAE and globally.',
      image: m.og,
    },
  })
  payload.logger.info('  home page')

  // ---------- About ----------
  const aboutLayout = [
    {
      blockType: 'hero',
      blockName: 'Banner',
      variant: 'page',
      title: 'Built to\ncommercialise sport.',
      highlightLastWord: true,
      headlineSize: 'fitted',
      imageStyle: 'bright',
      intro: richParagraph(
        'PLG Acachet combines a UAE relationship network, brand activation and media production capability, and sports analytics — ',
        { bold: 'organised around one objective: commercial return.' },
      ),
      links: [
        toPage(ourWork, 'See Our Work'),
        { label: 'Talk to Us', appearance: 'ghost', type: 'section', section: 'contact' },
      ],
      poster: ap.hero,
      showBrandMark: true,
    },
    {
      blockType: 'sectionNav',
      blockName: 'Section menu',
      source: 'sections',
      note: 'Also in About: Our Story · The Team · Join Us',
    },
    {
      blockType: 'leadText',
      blockName: 'Overview',
      anchorId: 'overview',
      navLabel: 'Overview',
      eyebrow: 'Overview',
      text: 'PLG Acachet brings together Acachet’s relationships across UAE government and corporate bodies, PLG’s decade in top tier esports, sports and phygital event and media production, and Mujtamae’s sports analytics platform. The result is a consultancy that can structure a partnership, sell it, deliver it and measure it.',
      textSize: 'lg',
      highlightMode: 'tail',
      highlight: 'structure a partnership, sell it, deliver it and measure it.',
      animation: 'scrollReveal',
      diagram: 'merge',
      mergeItems: [
        { label: 'Relationships', name: 'Acachet', text: 'Relationships across UAE government and corporate bodies.' },
        { label: 'Production', name: 'PLG', text: 'A decade in top tier esports, sports and phygital event and media production.' },
        { label: 'Analytics', name: 'Mujtamae', text: 'The sports analytics platform that measures the return.' },
      ],
    },
    {
      blockType: 'cardCarousel',
      blockName: 'Three pillars',
      anchorId: 'pillars',
      navLabel: 'Three Pillars',
      theme: 'light',
      cardStyle: 'pillar',
      eyebrow: 'Three Pillars',
      title: 'Relationships. Delivery. Proof.',
      note: 'What each programme stands on, from the first introduction to the final report.',
      cards: [
        {
          title: 'Relationships',
          tag: 'Network',
          text: 'An established network across UAE government, sovereign-adjacent institutions and major corporates, built over more than a decade.',
          image: ap.relationships,
        },
        {
          title: 'Delivery',
          tag: 'Production',
          text: 'Production, tournament operations and broadcast, delivered to an international standard.',
          image: ap.delivery,
        },
        {
          title: 'Proof',
          tag: 'Analytics',
          text: 'An analytics platform that measures the return on every activation we run.',
          image: ap.proof,
        },
      ].map((c) => ({ ...c, hasLink: false })),
    },
    {
      blockType: 'mediaText',
      blockName: 'Mujtamae',
      anchorId: 'mujtamae',
      navLabel: 'Mujtamae',
      variant: 'card',
      eyebrow: 'Mujtamae',
      title: 'The analytics behind the programme.',
      gradientTitle: true,
      body: paragraphs(
        'Mujtamae is PLG Acachet’s sports analytics platform. It brings together sports communities and full-spectrum sports analytics, giving rights holders, brands and partners a measured view of audience, engagement and commercial return across sport, esports and phygital.',
      ),
      listHeading: 'Where it fits',
      listItems: [
        {
          title: 'Strategy & Consulting',
          text: 'Models audience, engagement and commercial return before a partnership is structured and taken to market.',
        },
        {
          title: 'Events & Activations',
          text: 'Measures every activation live and after the event, against the objectives agreed in the deal.',
        },
      ],
      showButton: true,
      link: { label: 'Request a Sample Report', appearance: 'primary', type: 'section', section: 'contact' },
      image: ap.mujtamae,
      imageLabel: 'Mujtamae',
      imagePosition: 'left',
      report: {
        title: 'Mujtamae · Programme view',
        badge: 'Live',
        bars: [
          { label: 'Audience', value: 78 },
          { label: 'Engagement', value: 64 },
          { label: 'Commercial return', value: 86 },
        ],
        caption: 'Illustrative UI — sport · esports · phygital',
      },
    },
    {
      blockType: 'statements',
      blockName: 'Vision & Mission',
      anchorId: 'vision',
      navLabel: 'Vision & Mission',
      eyebrow: 'Vision & Mission',
      title: 'Why we exist.',
      gradientTitle: true,
      items: [
        {
          label: 'Vision',
          text: 'To be the commercial partner that rights holders and brands trust to move between the UAE and the world.',
        },
        {
          label: 'Mission',
          text: 'To commercialise third-party IP through sponsorship sales, partnerships and media — and to show the return.',
        },
      ],
      showBrandMark: true,
    },
    {
      blockType: 'backgroundText',
      blockName: 'Why the UAE',
      anchorId: 'uae',
      navLabel: 'Why the UAE',
      eyebrow: 'Why The UAE?',
      title: 'A market in its own right. A base for every region.',
      gradientTitle: true,
      text: 'The UAE is one of the world’s fastest-growing sports markets, with major international properties, a young and digitally engaged population, and sustained national investment in technology. It is a significant market in its own right, and a strong base from which to work across regions.',
      image: ap.uae,
      ticker: [
        'One of the fastest-growing sports markets',
        'Major international properties',
        'Young, digitally engaged population',
        'Sustained investment in technology',
      ].map((text) => ({ text })),
    },
    {
      blockType: 'ownership',
      blockName: 'Our ownership',
      anchorId: 'ownership',
      navLabel: 'Our Ownership',
      eyebrow: 'Our Ownership',
      title: 'Part of an established group.',
      body: paragraphs(
        'PLG Acachet is part of Muller & Phipps Middle East Group Holdings (M&P Group ME), a technology distribution group with sales, marketing and distribution operations across the UAE and wider MEA region. M&P Group ME is part of The Getz Group, an international marketing, distribution and sourcing group founded in 1852 and operating in more than 50 countries.',
      ),
      facts: [
        { value: '1852', label: 'Getz Group founded' },
        { value: '50+', label: 'Countries' },
        { value: 'UAE · MEA', label: 'Regional presence' },
      ],
      closing: richParagraph(
        { bold: 'For rights holders and brands,' },
        ' this means regional scale and the backing of an established international group.',
      ),
      levels: [
        {
          name: 'The Getz Group',
          tag: 'Parent group',
          detail: 'Est. 1852',
          text: 'International marketing, sales, distribution, sourcing, manufacturing and licensing, across more than 50 countries.',
          figure: '50+',
          figureLabel: 'Countries',
        },
        {
          name: 'M&P Group ME',
          tag: 'Regional holding',
          detail: 'Technology distribution',
          text: 'Technology distribution across the UAE and MEA. Provides regional scale and presence.',
          figure: 'MEA',
          figureLabel: 'Region',
        },
        {
          name: 'PLG Acachet',
          tag: 'Our company',
          detail: 'Sports, phygital & media',
          text: 'Sports, phygital and media consultancy, based in the UAE.',
          figure: 'UAE',
          figureLabel: 'Home base',
        },
      ],
    },
    {
      blockType: 'linkTiles',
      blockName: 'More about us',
      anchorId: 'more',
      tileStyle: 'tall',
      eyebrow: 'More about us',
      title: 'The story, the people, the roles.',
      tiles: [
        {
          title: 'Our Story',
          text: 'How we got here. Three businesses. One commercial focus.',
          image: tile.story,
          link: { type: 'page', page: ourStory },
        },
        {
          title: 'The Team',
          text: 'The people behind PLG Acachet’s commercial, delivery and analytics work — based in the UAE, working internationally.',
          image: tile.team,
          link: { type: 'page', page: team },
        },
        {
          title: 'Join Us',
          text: 'We look for commercial judgement and delivery discipline — people who prefer evidence to assertion.',
          image: tile.join,
          link: { type: 'page', page: join },
        },
      ],
    },
    { blockType: 'ctaBanner', blockName: 'Call to action', anchorId: 'contact', useDefault: true },
  ]
  await page('about', 'About Us', {
    layout: aboutLayout as Page['layout'],
    footerStyle: 'aboutUs',
    meta: {
      title: 'About Us | PLG Acachet',
      description:
        'PLG Acachet combines a UAE relationship network, brand activation and media production, and sports analytics, organised around one objective: commercial return.',
      image: m.og,
    },
  })
  payload.logger.info('  about page')

  // ---------- Our Story ----------
  const storyLayout = [
    {
      blockType: 'hero',
      blockName: 'Banner',
      variant: 'page',
      title: 'How we got here.',
      highlightLastWord: true,
      headlineSize: 'oneLine',
      imageStyle: 'dim',
      intro: richParagraph({ bold: 'Three businesses.' }, ' One commercial focus.'),
      links: [toPage(ourWork, 'See Our Work'), toPage(team, 'Meet the Team', undefined, 'ghost')],
      poster: m.intro,
      showBrandMark: false,
    },
    { blockType: 'sectionNav', blockName: 'Section menu', source: 'menu' },
    {
      blockType: 'leadText',
      blockName: 'The Combination',
      anchorId: 'combination',
      eyebrow: 'The Combination',
      text: 'PLG Acachet unites three businesses that previously operated separately. Acachet built relationships across UAE government and corporate bodies over more than a decade, delivering city-scale and corporate sport programming. PLG built a decade of esports and phygital delivery — tournaments, broadcast and community programming. Mujtamae built the platform to measure return on sport, esports and phygital activation.',
      textSize: 'md',
      animation: 'scrollReveal',
      highlightMode: 'words',
      highlight: 'Acachet, PLG, Mujtamae',
      diagram: 'weave',
      weaveStartLabel: 'Previously separate',
      weaveEndLabel: 'Now one business',
      weaveItems: [
        {
          name: 'Acachet',
          tag: 'Relationships · 10+ years',
          text: 'UAE government and corporate bodies. City-scale and corporate sport programming.',
          image: m.bridge,
        },
        {
          name: 'PLG',
          tag: 'Delivery · A decade',
          text: 'Esports and phygital. Tournaments, broadcast and community programming.',
          image: m.workUci,
        },
        {
          name: 'Mujtamae',
          tag: 'Measurement · Platform',
          text: 'Measures return on sport, esports and phygital activation.',
          image: m.stat4,
        },
      ],
      weaveResult: 'PLG Acachet',
      weaveNote: 'One commercial focus.',
      showClosing: true,
      closingText: 'The combined business in practice, across sport, esports and phygital programmes.',
      closingLink: toPage(ourWork, 'See our work'),
    },
    {
      blockType: 'linkTiles',
      blockName: 'More about us',
      anchorId: 'more',
      tileStyle: 'standard',
      eyebrow: 'More about us',
      title: 'The people, the roles.',
      tiles: [
        {
          title: 'The Team',
          text: 'The people behind PLG Acachet’s commercial, delivery and analytics work — based in the UAE, working internationally.',
          image: tile.team,
          link: { type: 'page', page: team },
        },
        {
          title: 'Join Us',
          text: 'We look for commercial judgement and delivery discipline — people who prefer evidence to assertion.',
          image: tile.join,
          link: { type: 'page', page: join },
        },
      ],
    },
    { blockType: 'ctaBanner', blockName: 'Call to action', anchorId: 'contact', useDefault: true },
  ]
  await page('our-story', 'Our Story', {
    parent: about,
    layout: storyLayout as Page['layout'],
    meta: {
      title: 'Our Story | PLG Acachet',
      description: 'How PLG Acachet got here: three businesses that previously operated separately, one commercial focus.',
      image: m.og,
    },
  })
  payload.logger.info('  our story page')

  // ---------- team members (names, titles and photos from the prototype; bios and social handles to follow from PLG) ----------
  type Member = [name: string, jobTitle: string, group: string, department: string, photo?: string, head?: boolean]
  const people: Member[] = [
    ['Matthew Pickering', 'Chief Executive Officer', 'management', 'top', 'matthew'],
    ['Jeraz Pastakia', 'Account Director', 'management', 'commercial', 'jeraz', true],
    ['Gisli Gudnason', 'Technical Director', 'management', 'delivery', 'gisli', true],
    ['Younus Khan', 'Finance Manager', 'management', 'operations', 'younus', true],
    ['Jesse Tasnim Emad', 'Graphic Designer / Artworker', 'creative', 'delivery', 'jesse'],
    ['Omar Gomma', 'Content Creator', 'creative', 'delivery', 'omar'],
    ['Khalid Salim', 'Copy Editor', 'creative', 'delivery', 'khalid'],
    ['Sherif Saed', 'Social Media Manager', 'creative', 'commercial'],
    ['Sami Alam', 'Esports & Community Manager', 'staff', 'commercial', 'sami'],
    ['Emma Valdez', 'Office Manager', 'staff', 'operations'],
    ['Stanley Kinyanjui', 'Office Organizer', 'staff', 'operations', 'stanley'],
  ]
  for (const [i, [name, jobTitle, group, department, photo, head]] of people.entries()) {
    await upsert(payload, 'team-members', { name: { equals: name } }, {
      name,
      jobTitle,
      group,
      department,
      headOfDepartment: Boolean(head),
      accountOwner: group === 'management',
      photo: photo ? await upsertMedia(payload, { file: `team/${photo}.webp`, alt: name, focalX: 50, focalY: 20 }) : null,
      // placeholders until PLG supplies each person's profiles (the prototype links them to "#")
      linkedin: 'https://www.linkedin.com/',
      instagram: 'https://www.instagram.com/',
      x: 'https://x.com/',
      sortOrder: i,
    })
  }
  payload.logger.info('  team members')

  // ---------- The Team ----------
  const teamLayout = [
    {
      blockType: 'hero',
      blockName: 'Banner',
      variant: 'page',
      title: 'The team.',
      highlightLastWord: true,
      largerOnPhones: true,
      headlineSize: 'wrap',
      imageStyle: 'dim',
      intro: richParagraph('The people behind PLG Acachet’s commercial, delivery and analytics work — ', {
        bold: 'based in the UAE, working internationally.',
      }),
      links: [
        { label: 'Meet the Leadership', appearance: 'primary', type: 'section', section: 'people' },
        toPage(join, 'Join Us', undefined, 'ghost'),
      ],
      poster: m.stat1,
      showBrandMark: false,
    },
    { blockType: 'sectionNav', blockName: 'Section menu', source: 'menu' },
    {
      blockType: 'teamDirectory',
      blockName: 'Leadership',
      anchorId: 'people',
      eyebrow: 'Leadership',
      intro:
        'Commercial leaders, producers, creatives, technologists and analysts working as one team around every brief, with a named senior owner on every account.',
      highlight: 'named senior owner',
      showOrgChart: true,
      showFilter: true,
    },
    {
      blockType: 'groupScale',
      blockName: 'Group scale',
      anchorId: 'group',
      eyebrow: 'Group scale',
      text: 'Every account is owned by a senior name, and stands on the balance sheet, governance and reach of Getz Group and M&P Group Middle East behind it.',
      chain: [{ name: 'PLG Acachet' }, { name: 'M&P Group Middle East' }, { name: 'Getz Group' }],
      showLink: true,
      link: { label: 'See the full ownership structure', type: 'page', page: about, section: 'ownership' },
    },
    {
      blockType: 'linkTiles',
      blockName: 'More about us',
      anchorId: 'more',
      tileStyle: 'standard',
      eyebrow: 'More about us',
      title: 'The story, the roles.',
      tiles: [
        {
          title: 'Our Story',
          text: 'Three businesses. One commercial focus.',
          image: tile.story,
          link: { type: 'page', page: ourStory },
        },
        {
          title: 'Join Us',
          text: 'We look for commercial judgement and delivery discipline — people who prefer evidence to assertion.',
          image: tile.join,
          link: { type: 'page', page: join },
        },
      ],
    },
    { blockType: 'ctaBanner', blockName: 'Call to action', anchorId: 'contact', useDefault: true },
  ]
  await page('team', 'The Team', {
    parent: about,
    layout: teamLayout as Page['layout'],
    meta: {
      title: 'The Team | PLG Acachet',
      description: 'The people behind PLG Acachet’s commercial, delivery and analytics work, based in the UAE and working internationally.',
      image: m.og,
    },
  })
  payload.logger.info('  team page')

  // ---------- open roles (titles, teams and locations from the prototype; descriptions to follow from PLG) ----------
  type RoleSeed = [title: string, team: string, location: string]
  const openRoles: RoleSeed[] = [
    ['Partnerships Manager', 'commercial', 'Dubai, UAE'],
    ['Senior Producer, Live Events', 'delivery', 'Dubai, UAE'],
    ['Tournament Operations Lead', 'delivery', 'Dubai, UAE'],
    ['Motion Designer', 'creative', 'Dubai, UAE'],
    ['Data Analyst, Mujtamae', 'analytics', 'Dubai, UAE'],
    ['Business Development Manager, Europe', 'commercial', 'London, UK'],
  ]
  for (const [i, [title, team, location]] of openRoles.entries()) {
    await upsert(payload, 'roles', { title: { equals: title } }, {
      title,
      team,
      location,
      employmentType: 'fullTime',
      isOpen: true,
      sortOrder: i,
    })
  }
  payload.logger.info('  open roles')

  // ---------- Join Us ----------
  const joinLayout = [
    {
      blockType: 'hero',
      blockName: 'Banner',
      variant: 'page',
      title: 'Join us.',
      highlightLastWord: true,
      largerOnPhones: true,
      headlineSize: 'wrap',
      imageStyle: 'dim',
      intro: richParagraph('Work across markets, disciplines and formats — ', {
        bold: 'from strategy to live delivery, and from the physical arena to the digital world.',
      }),
      links: [
        { label: 'Explore Opportunities', appearance: 'primary', type: 'section', section: 'roles' },
        { label: 'Send Us Your Profile', appearance: 'ghost', type: 'section', section: 'apply' },
      ],
      poster: m.serviceCard,
      showBrandMark: false,
    },
    { blockType: 'sectionNav', blockName: 'Section menu', source: 'menu' },
    {
      blockType: 'leadText',
      blockName: 'Why join',
      anchorId: 'why',
      eyebrow: 'Why Join',
      text: 'We are building an agency for people who refuse to stay in a lane: commercial thinking, cultural instinct, production discipline and a habit of measuring what actually happened.',
      textSize: 'md',
      animation: 'scrollReveal',
      highlightMode: 'phrase',
      highlight: 'refuse to stay in a lane:',
      diagram: 'cross',
      crossItems: [
        { label: 'The deal', name: 'Commercial thinking', text: 'Sponsorship sales, partnerships and strategy.' },
        { label: 'The audience', name: 'Cultural instinct', text: 'Sport, esports and the fans around them.' },
        { label: 'The event', name: 'Production discipline', text: 'Live production, broadcast and media.' },
        { label: 'The report', name: 'Measuring what happened', text: 'Evidence for the client, not assertion.' },
      ],
      showDetails: true,
      detailsHeading: 'Where the work goes',
      detailsText:
        'The work is ambitious, international and visible — in the UAE and in the markets we are opening across Asia, Europe and North America.',
      detailsList: [
        { name: 'United Arab Emirates', tag: 'Home base', highlight: true },
        { name: 'Asia', tag: 'Opening' },
        { name: 'Europe', tag: 'Opening' },
        { name: 'North America', tag: 'Opening' },
      ],
      showClosing: false,
    },
    {
      blockType: 'statement',
      blockName: 'Who we look for',
      style: 'band',
      text: 'We look for commercial judgement and delivery discipline — people who prefer evidence to assertion.',
      highlight: 'evidence to assertion.',
      animation: 'none',
      showBrandMarks: false,
    },
    {
      blockType: 'openRoles',
      blockName: 'Open roles',
      anchorId: 'roles',
      eyebrow: 'Open Roles',
      title: 'Current openings.',
      gradientTitle: true,
      showFilter: true,
      applyLabel: 'Apply for this role',
      applySection: 'apply',
      emptyText: 'No open roles in this team right now. Send us your profile and we’ll keep it on file.',
      footerText: 'Don’t see your role? We still want to hear from you.',
      footerLink: { label: 'Send Us Your Profile', appearance: 'ghost', type: 'section', section: 'apply' },
    },
    {
      blockType: 'form',
      blockName: 'Send us your profile',
      anchorId: 'apply',
      formType: 'application',
      eyebrow: 'Send Us Your Profile',
      title: 'Tell us where you fit.',
      lede: 'PLG Acachet works across sponsorship sales, strategy, live production and media. The people who do best here are comfortable moving between a commercial negotiation, a live event and a client report.',
      submitLabel: 'Send Profile',
      successMessage: 'We keep profiles on file and get in touch when a role fits.',
      note: 'We keep profiles on file and get in touch when a role fits.',
    },
    {
      blockType: 'linkTiles',
      blockName: 'More about us',
      anchorId: 'more',
      tileStyle: 'standard',
      eyebrow: 'More about us',
      title: 'The story, the people.',
      tiles: [
        {
          title: 'Our Story',
          text: 'Three businesses. One commercial focus.',
          image: tile.story,
          link: { type: 'page', page: ourStory },
        },
        {
          title: 'The Team',
          text: 'The people behind PLG Acachet’s commercial, delivery and analytics work — based in the UAE, working internationally.',
          image: tile.team,
          link: { type: 'page', page: team },
        },
      ],
    },
  ]
  await page('join', 'Join Us', {
    parent: about,
    layout: joinLayout as Page['layout'],
    meta: {
      title: 'Join Us | PLG Acachet',
      description: 'Careers at PLG Acachet: work across markets, disciplines and formats, from strategy to live delivery.',
      image: m.og,
    },
  })
  payload.logger.info('  join us page')

  // ---------- Services ----------
  const sm = {
    hero: await upsertMedia(payload, { file: 'services-hero-stage.webp' }),
    catStrategy: await upsertMedia(payload, { file: 'svc-cat-strategy.webp' }),
    catEvents: await upsertMedia(payload, { file: 'svc-cat-events.webp' }),
    catMedia: await upsertMedia(payload, { file: 'svc-cat-media.webp' }),
    catCreative: await upsertMedia(payload, { file: 'svc-cat-creative.webp', focalX: 86, focalY: 50 }),
    strategy: await upsertMedia(payload, { file: 'svc-strategy.webp', alt: 'Live interview set at Games of the Future, Abu Dhabi 2025' }),
    events: await upsertMedia(payload, { file: 'svc-events.webp', alt: 'Games of the Future fight arena with a live crowd, Abu Dhabi 2025' }),
    media: await upsertMedia(payload, { file: 'svc-media.webp', alt: 'Rider at the UCI Cycling Esports World Championships press conference, Abu Dhabi 2024' }),
    creative1: await upsertMedia(payload, { file: 'svc-creative-1.webp', alt: 'PUBG Mobile x KFC campaign key visual' }),
    creative2: await upsertMedia(payload, { file: 'svc-creative-2.webp', alt: 'Green-screen shoot for the PUBG Mobile x KFC campaign' }),
  }
  const sub = (title: string, text: string, extra: Record<string, unknown> = {}) => ({ title, text, ...extra })
  const servicesLayout = [
    {
      blockType: 'hero',
      blockName: 'Banner',
      variant: 'page',
      title: 'Four services.\nOne commercial focus.',
      highlightLastWord: true,
      headlineSize: 'fitted',
      smallerOnPhones: true,
      imageStyle: 'dim',
      intro: richParagraph('Every engagement is built around the same goal: ', {
        bold: 'commercial value for the property, and measurable return for the partner.',
      }),
      links: [
        { label: 'Explore each service below', appearance: 'primary', type: 'section', section: 'categories' },
        toPage(contact, 'Talk to Us', undefined, 'ghost'),
      ],
      poster: sm.hero,
      showBrandMark: false,
    },
    { blockType: 'sectionNav', blockName: 'Services menu', source: 'sections', barStyle: 'sticky' },
    {
      blockType: 'linkTiles',
      blockName: 'Four categories',
      anchorId: 'categories',
      tileStyle: 'numbered',
      eyebrow: 'Four Categories',
      title: 'From the commercial case to the creative.',
      gradientTitle: true,
      tiles: [
        { title: 'Strategy & Consulting', image: sm.catStrategy, link: { type: 'section', section: 'strategy' } },
        { title: 'Events & Activations', image: sm.catEvents, link: { type: 'section', section: 'events' } },
        { title: 'Media', image: sm.catMedia, link: { type: 'section', section: 'media' } },
        { title: 'Creative', image: sm.catCreative, link: { type: 'section', section: 'creative' } },
      ],
    },
    {
      blockType: 'leadText',
      blockName: 'Our approach',
      anchorId: 'approach',
      eyebrow: 'Our approach',
      heading: 'Commercial strategy for sports and media IP.',
      text: 'We commercialise rights holders’ IP through sponsorship sales. For brands entering sport and phygital, we broker the deal and secure the strongest terms — in the UAE and in international markets.',
      textSize: 'sm',
      band: true,
      notes: [{ text: 'In the UAE' }, { text: 'In international markets' }],
      animation: 'scrollReveal',
      highlightMode: 'none',
      diagram: 'none',
      showDetails: false,
      showClosing: false,
    },
    {
      blockType: 'serviceDetail',
      blockName: 'Strategy & Consulting',
      anchorId: 'strategy',
      navLabel: 'Strategy & Consulting',
      title: 'Strategy & Consulting',
      lead: 'Sponsorship sales, partnerships, media rights, technology, data and IP commercialisation — the commercial foundation of every programme.',
      links: [toPage(contact, 'Talk Strategy')],
      content: [
        { blockType: 'svcImage', image: sm.strategy, caption: 'The commercial foundation' },
        {
          blockType: 'svcList',
          items: [
            sub('Sponsorship', 'We sell sponsorship on behalf of rights holders, events and venues — valuing and packaging inventory, then taking it to brands in the UAE and internationally. Pricing is set against market benchmarks, not aspiration.', { tag: 'Our core service' }),
            sub('Partnerships', 'Structuring partnerships between brands and rights holders. For brands, we broker the deal for maximum brand value, then activate around the sponsorship. Commercial terms are built to outlast a single season.'),
            sub('Media rights', 'Valuation, negotiation and distribution strategy for broadcast and digital media rights, across traditional and emerging platforms.'),
            sub('Technology and innovations', 'Phygital format development — sport that combines physical competition with gaming mechanics, live data and digital interaction — designed with a commercial model from the start.'),
            sub('Data optimisation', 'Our sports analytics platform, applied at the consulting stage — drawing on sports communities and full-spectrum sports analytics to model audience, engagement and commercial return before a programme is committed.', {
              tag: 'Mujtamae',
              showLink: true,
              link: { label: 'How Mujtamae fits', type: 'page', page: about, section: 'mujtamae' },
            }),
            sub('Licensing and IP management', 'Commercialisation of intellectual property through licensing structures, brand protection and long-term value management.'),
          ],
        },
      ],
    },
    {
      blockType: 'serviceDetail',
      blockName: 'Events & Activations',
      anchorId: 'events',
      navLabel: 'Events & Activations',
      title: 'Events & Activations',
      lead: 'Partnership and brand activation, event and tournament delivery that gives sponsors visible, measurable value.',
      links: [toPage(contact, 'Talk Delivery')],
      content: [
        { blockType: 'svcImage', image: sm.events, caption: 'Delivering the partnership on the ground' },
        {
          blockType: 'svcList',
          items: [
            sub('Media production', 'Studio and remote broadcast, content capture and post-production — built for how audiences actually watch.'),
            sub('Event management', 'End-to-end delivery of live events and tournaments — venue, logistics and on-site operations, at any scale.'),
            sub('Brand activations', 'Campaigns created and delivered in line with the sponsorship — physical and phygital brand experiences that activate the partner around the commercial deal.'),
            sub('Data management', 'Live and post-event measurement through our analytics platform, so every activation is reported on against its objectives.', { tag: 'Mujtamae' }),
          ],
        },
      ],
    },
    {
      blockType: 'serviceDetail',
      blockName: 'Media',
      anchorId: 'media',
      navLabel: 'Media',
      title: 'Media',
      hook: 'Influencer programmes, built around the idea.',
      lead: 'Highly creative influencer marketing for sports properties and their partners, planned and delivered through FUZE, our proprietary platform — built to deliver tangible results.',
      links: [toPage(contact, 'Talk Media')],
      content: [
        {
          blockType: 'svcHighlight',
          label: 'Our proprietary platform',
          name: 'FUZE',
          note: 'Influencer platform',
          text: 'Every influencer programme we run is planned and delivered through FUZE — from the first brief to the final report.',
        },
        {
          blockType: 'svcList',
          items: [
            sub('Social media', 'Channel strategy and content for sports and brand partnerships, built to support sponsor objectives.'),
            sub('Influencers', 'Creative-led influencer programmes — talent selection, briefing, content and reporting — delivered through FUZE.', { tag: 'FUZE' }),
            sub('Design and creative strategy', 'The creative thinking behind each programme, developed with our Creative team.', {
              showLink: true,
              link: { label: 'Meet Creative', type: 'section', section: 'creative' },
            }),
          ],
        },
        { blockType: 'svcImage', image: sm.media, caption: 'Built around the idea' },
      ],
    },
    {
      blockType: 'serviceDetail',
      blockName: 'Creative',
      anchorId: 'creative',
      navLabel: 'Creative',
      title: 'Creative',
      hook: 'Creative that supports the commercial case.',
      lead: 'Design and creative direction that gives sports properties and their partners a distinct identity and a clear message.',
      links: [toPage(contact, 'Talk Creative'), toPage(ourWork, 'See Our Work', undefined, 'ghost')],
      content: [
        {
          blockType: 'svcCollage',
          images: [{ image: m.stat3 }, { image: sm.creative1 }, { image: sm.creative2 }],
        },
      ],
    },
    { blockType: 'ctaBanner', blockName: 'Call to action', anchorId: 'contact', useDefault: true },
  ]
  await page('services', 'Services', {
    layout: servicesLayout as Page['layout'],
    meta: {
      title: 'Services | PLG Acachet',
      description: 'Four services, one commercial focus: commercial value for the property, and measurable return for the partner.',
      image: m.og,
    },
  })
  payload.logger.info('  services page')

  // ---------- Our Work ----------
  const ourWorkLayout = [
    {
      blockType: 'hero',
      blockName: 'Banner',
      variant: 'page',
      title: 'Selected work.',
      highlightLastWord: true,
      headlineSize: 'fitted',
      smallerOnPhones: true,
      imageStyle: 'dim',
      intro: richParagraph('Programmes for rights holders and brands, ', {
        bold: 'each measured against commercial objectives.',
      }),
      links: [
        { label: 'View Case Studies', appearance: 'primary', type: 'section', section: 'cases' },
        toPage(contact, 'Talk to Us', undefined, 'ghost'),
      ],
      poster: await upsertMedia(payload, { file: 'our-work-banner-poster.webp', alt: 'Games of the Future Abu Dhabi 2025' }),
      video: await upsertMedia(payload, { file: 'our-work-banner.mp4', alt: 'Games of the Future Abu Dhabi 2025' }),
      showBrandMark: false,
    },
    {
      blockType: 'caseStudyGrid',
      blockName: 'Case studies',
      anchorId: 'cases',
      showFilter: true,
      filterLabel: 'Filter',
      allLabel: 'All work',
      exploreLabel: 'Explore Project',
      emptyText: 'No case studies under this service yet.',
      nextLabel: 'Next case study',
      ctaLink: { label: 'Discuss a Similar Challenge', appearance: 'primary', type: 'page', page: contact },
    },
    { blockType: 'logoMarquee', blockName: 'Brands we’ve worked with', label: 'Brands we’ve worked with' },
    { blockType: 'ctaBanner', blockName: 'Call to action', anchorId: 'contact', useDefault: true },
  ]
  await page('our-work', 'Our Work', {
    layout: ourWorkLayout as Page['layout'],
    meta: {
      title: 'Our Work | PLG Acachet',
      description: 'Selected work: programmes for rights holders and brands, each measured against commercial objectives.',
      image: m.og,
    },
  })
  payload.logger.info('  our work page')

  // ---------- Contact ----------
  const ct = {
    // the banner crops contact-bg at 70% / 50%; the call-to-action banner keeps its own crop, so a copy
    hero: await upsertMedia(payload, { file: 'contact-bg.webp', as: 'contact-bg-hero.webp', focalX: 70, focalY: 50 }),
    office: await upsertMedia(payload, {
      file: 'about-hero.webp',
      as: 'about-hero-office.webp',
      alt: 'Burj Khalifa above the BALLERS venue in Dubai, framed by greenery',
      focalX: 80,
      focalY: 50,
    }),
  }
  const contactLayout = [
    {
      blockType: 'hero',
      blockName: 'Banner',
      variant: 'page',
      title: 'What should sport\ndo next?',
      highlightLastWord: true,
      headlineSize: 'fitted',
      smallerOnPhones: true,
      imageStyle: 'dim',
      intro: richParagraph('A market to enter. A property to take global. An asset to commercialise. A format nobody has run before. ', {
        bold: 'Tell us the ambition.',
      }),
      links: [],
      poster: ct.hero,
      showBrandMark: false,
    },
    {
      blockType: 'form',
      blockName: 'Enquiry',
      anchorId: 'enquiry',
      formType: 'contact',
      eyebrow: 'Start the Conversation',
      title: 'Tell us the ambition.',
      lede: 'Rights holder, brand or partner: tell us what you want sport to do next, and we’ll come back with how we’d approach it.',
      promises: [
        { title: 'A reply within two business days.', text: 'Every enquiry is answered.' },
        { title: 'A senior name from the start.', text: 'The person who replies is the person who owns the account.' },
        { title: 'The UAE and beyond.', text: 'Into the UAE, or from the UAE to international markets.' },
      ],
      asideText: 'Looking for a role?',
      asideLink: { label: 'See open roles', type: 'page', page: join },
      interestsLabel: 'What are you looking to unlock?',
      interestsHint: 'Choose any that apply',
      interests: [
        'Bring a brand, rights or IP into the UAE',
        'Take a property or platform international',
        'Commercialise an asset or sponsorship platform',
        'Build a partnership',
        'Create an event or experience',
        'Develop a phygital format',
        'Grow an audience',
        'Measure and prove return',
        'Careers',
        'Something else',
      ].map((label) => ({ label, showsNote: label === 'Careers' })),
      interestNote: 'Applying for a role? Open positions and CV upload are on',
      interestNoteLink: { label: 'Join Us', type: 'page', page: join, section: 'roles' },
      messageLabel: 'Tell us about the ambition',
      messagePlaceholder: 'What you’re working on, where, and what success would look like.',
      consentText: 'I agree to PLG Acachet using my details to respond to this enquiry.',
      submitLabel: 'Start the Conversation',
      successTitle: 'Thank you. We’ll be in touch within two business days.',
      successMessage: 'your enquiry is with the team.',
    },
    {
      blockType: 'offices',
      blockName: 'Offices',
      anchorId: 'offices',
      eyebrow: 'Offices',
      title: 'Based in the UAE.',
      gradientTitle: true,
      lede: 'One team in Dubai, working with partners across international markets. Write, call or come and see us.',
      image: ct.office,
      tag: 'Head office',
      city: 'Dubai, UAE',
      timeZone: 'Asia/Dubai',
      email: 'info@powerleaguegaming.com',
      phone: '+971 4 876 48133',
      address: 'Unit B33, Production City\nDubai, UAE',
      directionsQuery: 'Production City Dubai UAE',
      hours: 'Sunday – Thursday\n09:00 – 18:00 GST',
    },
  ]
  await page('contact', 'Contact', {
    layout: contactLayout as Page['layout'],
    meta: {
      title: 'Contact | PLG Acachet',
      description: 'What should sport do next? Tell PLG Acachet the ambition: a market to enter, a property to take global, an asset to commercialise.',
      image: m.og,
    },
  })
  payload.logger.info('  contact page')

  // ---------- Legal (Terms, Privacy Policy, Cookies) ----------
  // The prototype's outline and placeholder text, to be replaced by counsel-approved wording (see the notice box).
  const P1 = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer in mauris eu nibh euismod gravida. Duis ac tellus et risus vulputate vehicula, donec lobortis risus a elit etiam tempor ut ullamcorper ligula.'
  const P2 = 'Curabitur pretium tincidunt lacus, nulla gravida orci a odio. Nullam varius, turpis et commodo pharetra, est eros bibendum elit, nec luctus magna felis sollicitudin mauris. Integer in mauris eu nibh euismod gravida.'
  const L3 = ['Lorem ipsum dolor sit amet, consectetur adipiscing elit', 'Sed do eiusmod tempor incididunt ut labore et dolore', 'Ut enim ad minim veniam, quis nostrud exercitation']
  type LegalSec = { t: string; list?: boolean; links?: boolean; key?: boolean; must?: string; cats?: boolean; table?: boolean; prefs?: boolean }
  const legalSections = (doc: 'terms' | 'privacy' | 'cookies', secs: LegalSec[]) =>
    secs.map((s, i) => {
      const blocks: Parameters<typeof docBody> = [{ p: [P1] }]
      if (i % 3 === 1) blocks.push({ p: [P2] })
      if (s.list) blocks.push({ ul: L3.map((x) => [x]) })
      if (s.cats)
        blocks.push({
          ul: [
            [{ bold: 'Strictly necessary:' }, ' [what they do; always on]'],
            [{ bold: 'Analytics:' }, ' [what they measure; consent-based]'],
            [{ bold: 'Functional:' }, ' [what they remember; consent-based]'],
            [{ bold: 'Marketing:' }, ' [what they do; consent-based]'],
          ],
        })
      if (s.links)
        blocks.push({
          p:
            doc === 'terms'
              ? ['How we handle personal data is set out in our ', { link: 'Privacy Policy', page: privacy }, ', and our use of cookies in ', { link: 'Cookies', page: cookies }, '.']
              : ['Details of the cookies this website uses are set out in ', { link: 'Cookies', page: cookies }, '.'],
        })
      return {
        title: s.t,
        highlight: Boolean(s.key),
        mustLabel: s.must ?? null,
        mustNote: 'Counsel to confirm scope.',
        body: docBody(...blocks),
        cookieTable: s.table
          ? (['necessary', 'analytics', 'functional', 'marketing'] as const).map((category, k) => ({
              name: '[cookie_name]',
              provider: '[Provider]',
              purpose: '[Purpose]',
              category,
              duration: k === 0 ? '[Session]' : '[Duration]',
            }))
          : [],
        showContactCard: /^contact/i.test(s.t),
        showPreferencesButton: Boolean(s.prefs),
      }
    })
  const legalCommon = {
    facts: [
      { label: 'Last updated', value: '[DD Month YYYY]' },
      { label: 'Effective from', value: '[DD Month YYYY]' },
      { label: 'Version', value: '0.1 draft' },
    ],
    showBrandMark: true,
    switcherLabel: 'Legal',
    documents: [terms, privacy, cookies],
    askLink: { label: 'Contact Us', appearance: 'primary', type: 'page', page: contact },
  }
  const legalDoc = (data: Record<string, unknown>) => [{ blockType: 'legalDocument', blockName: 'Document', anchorId: 'doc', ...legalCommon, ...data }]
  await page('terms', 'Terms & Conditions', {
    parent: legal,
    layout: legalDoc({
      title: 'Terms & Conditions.',
      subtitle: 'The terms that apply when you use the PLG Acachet website.',
      noticeTitle: 'Full content requires drafting and approval by qualified counsel.',
      noticeText: 'The headings below are a suggested outline to help counsel and the content team. Replace every placeholder before publishing.',
      noticePoints: [],
      intro: '[Short plain-language summary of what these terms cover and who they apply to.]',
      sections: legalSections('terms', [
        { t: 'About these terms' },
        { t: 'Who we are' },
        { t: 'Using this website', list: true },
        { t: 'Intellectual property' },
        { t: 'Accuracy of information' },
        { t: 'Links to other websites' },
        { t: 'Limitation of liability' },
        { t: 'Privacy and cookies', links: true },
        { t: 'Changes to these terms' },
        { t: 'Governing law and jurisdiction' },
        { t: 'Contact us' },
      ]),
      askTitle: 'Questions about this document?',
    }) as Page['layout'],
    meta: { title: 'Terms & Conditions | PLG Acachet', description: 'The terms that apply when you use the PLG Acachet website.', image: m.og },
  })
  await page('privacy-policy', 'Privacy Policy', {
    parent: legal,
    layout: legalDoc({
      title: 'Privacy Policy.',
      subtitle: 'How PLG Acachet collects, uses and protects personal data, including data processed through Mujtamae.',
      noticeTitle: 'Full content requires qualified counsel.',
      noticeText: 'It must address:',
      noticePoints: [
        { text: 'UAE data protection requirements' },
        { text: 'Any GDPR exposure' },
        { text: 'Participation and engagement data processed by Mujtamae, our proprietary analytics platform' },
      ],
      intro: '[Short plain-language summary: who we are, what data we handle, and the rights people have over it.]',
      sections: legalSections('privacy', [
        { t: 'Who we are' },
        { t: 'What this policy covers' },
        { t: 'Information we collect', list: true },
        { t: 'Mujtamae: participation and engagement data', key: true, must: 'Must be covered' },
        { t: 'How we use information', list: true },
        { t: 'Legal basis for processing' },
        { t: 'Sharing information' },
        { t: 'International transfers' },
        { t: 'How long we keep information' },
        { t: 'Security' },
        { t: 'Your rights', must: 'UAE law and GDPR, where applicable' },
        { t: 'Cookies', links: true },
        { t: 'Changes to this policy' },
        { t: 'Contact and data protection enquiries' },
      ]),
      askTitle: 'Questions about this policy?',
    }) as Page['layout'],
    meta: { title: 'Privacy Policy | PLG Acachet', description: 'How PLG Acachet collects, uses and protects personal data, including data processed through Mujtamae.', image: m.og },
  })
  await page('cookies', 'Cookies', {
    parent: legal,
    layout: legalDoc({
      title: 'Cookies.',
      subtitle: 'Which cookies the PLG Acachet website uses, why, and how to change your choices.',
      noticeTitle: 'Full content requires qualified counsel and confirmation of the final cookie / consent platform.',
      noticeText: 'The cookie list and the preferences control depend on the consent platform chosen for launch.',
      noticePoints: [],
      intro: '[Short plain-language summary of what cookies are and how this site uses them.]',
      sections: legalSections('cookies', [
        { t: 'What cookies are' },
        { t: 'How we use cookies' },
        { t: 'Cookie categories', cats: true },
        { t: 'Cookies on this website', table: true },
        { t: 'Managing your preferences', prefs: true },
        { t: 'Changes to this policy' },
        { t: 'Contact us' },
      ]),
      askTitle: 'Questions about this policy?',
    }) as Page['layout'],
    meta: { title: 'Cookies | PLG Acachet', description: 'Which cookies the PLG Acachet website uses, why, and how to change your choices.', image: m.og },
  })
  // /legal itself forwards to the first document, like the prototype's legal.html
  await page('legal', 'Legal', { forwardTo: terms })
  payload.logger.info('  legal pages')

  // ---------- header & footer ----------
  const nav = (p: number, label: string, section?: string) => ({ label, type: 'page', page: p, ...(section ? { section } : {}) })
  await payload.updateGlobal({
    slug: 'site-settings',
    context,
    data: {
      headerLinks: [
        {
          ...nav(about, 'About us'),
          subLinks: [nav(about, 'Overview', 'overview'), nav(ourStory, 'Our Story'), nav(team, 'The Team'), nav(join, 'Join Us')],
        },
        nav(services, 'Service'),
        nav(ourWork, 'Our Work'),
        nav(contact, 'Contact'),
      ],
      cta: {
        eyebrow: 'Start a Conversation',
        title: 'Your next move starts here.',
        lede: 'A rights holder with IP to commercialise. A brand looking for the right property. Tell us what you’re working on.',
        link: { label: 'Talk to Us', type: 'page', page: contact },
        image: m.contactBg,
      },
      mobileMenuNote: '© 2026 PLG Acachet',
      company: {
        name: 'PLG Acachet',
        address: 'Unit B33, Production City\nDubai, UAE',
        email: 'info@powerleaguegaming.com',
        phone: '+971 4 876 48133',
      },
      footerLinks: [nav(about, 'About'), nav(services, 'Service'), nav(ourWork, 'Our work'), nav(contact, 'Contact')],
      // inner prototype pages use the long names; Home and About Us (Footer style "As About Us") the short ones
      legalLinks: [
        { ...nav(privacy, 'Privacy Policy'), shortLabel: 'Privacy' },
        { ...nav(terms, 'Terms and Conditions'), shortLabel: 'Terms & Conditions' },
        nav(cookies, 'Cookies'),
      ],
      social: [
        { platform: 'instagram', url: 'https://www.instagram.com/plgbuzz/' },
        { platform: 'linkedin', url: 'https://www.linkedin.com/company/powerleaguegaming/' },
      ],
      copyright: '© 2026 PLG Acachet. All rights reserved.',
    } as never,
  })
  payload.logger.info('  header & footer')

  payload.logger.info('Done.')
}

// `payload run` exits once this module finishes loading, so wait for the seed here.
try {
  await seed()
  process.exit(0)
} catch (err) {
  console.error(err)
  process.exit(1)
}
