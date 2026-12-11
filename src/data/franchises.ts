import { FranchiseConfig, TeamId } from '../types';

export const IPL_DEFAULT_PURSE_CR = 120;
export const IPL_MAX_SQUAD = 25;
export const IPL_MIN_SQUAD = 18;
export const IPL_MAX_OVERSEAS = 8;

export const FRANCHISES: FranchiseConfig[] = [
  {
    id: 'CSK',
    name: 'Chennai Super Kings',
    shortName: 'CSK',
    city: 'Chennai',
    homeGround: 'M. A. Chidambaram Stadium (Chepauk)',
    logoUrl: 'https://documents.iplt20.com/ipl/CSK/logos/Logooutline/CSKoutline.png',
    primaryColor: '#F9CD05',
    secondaryColor: '#1D3C8B',
    accentColor: '#FFD93D',
    textOnPrimary: '#0B1736',
    titles: [2010, 2011, 2018, 2021, 2023],
    persona: {
      codename: "Thala's Tacticians",
      archetype: 'Calculated Spin & Experience Builders',
      historicalAuctionDna:
        'Patiently waits out early marquee hype; targets multi-skill all-rounders (Jadeja, Stokes, Curran, Chahar), Chepauk spin chokers (Noor, Ashwin, Rashid, Theekshana), and dependable top-order anchors (Gaikwad, Conway).',
      aggression: 0.92,
      marqueeHunger: 0.9,
      purseDiscipline: 0.78,
      rolePriorities: { BAT: 1.1, WK: 1.05, ALL: 1.25, PACE: 1.05, SPIN: 1.32 },
      needsSummary:
        'Balances budget carefully across all 18+ slots, prioritizing Chepauk spin depth, batting all-rounders, and smart death-overs pace.',
      voiceLines: {
        openingBid: [
          'CSK calmly raises the paddle — straight from the Chepauk playbook.',
          'Chennai opens interest quietly with disciplined valuation.',
        ],
        warEscalation: [
          'CSK refuses to blink! They love multi-dimensional value here.',
          'Chennai is digging in — classic patient bidding war.',
        ],
        winReaction: [
          'Whistle Podu! Another calculated fit for the Yellow Brigade.',
          'Smart Chepauk business — CSK locks in their target.',
        ],
        dropOut: ['CSK folds the paddle — preserving purse for key spin & all-round targets.'],
      },
    },
  },
  {
    id: 'MI',
    name: 'Mumbai Indians',
    shortName: 'MI',
    city: 'Mumbai',
    homeGround: 'Wankhede Stadium',
    logoUrl: 'https://documents.iplt20.com/ipl/MI/Logos/Logooutline/MIoutline.png',
    primaryColor: '#004BA0',
    secondaryColor: '#D1AB3E',
    accentColor: '#38BDF8',
    textOnPrimary: '#FFFFFF',
    titles: [2013, 2015, 2017, 2019, 2020],
    persona: {
      codename: 'Wankhede Galacticos',
      archetype: 'Elite Pace Core & Power-Hitters',
      historicalAuctionDna:
        'Hunts superstar Indian white-ball match-winners (Bumrah, SKY, Hardik, Rohit) and elite new-ball overseas pacers (Boult, Archer), backed by sharp uncapped Indian finishers.',
      aggression: 1.02,
      marqueeHunger: 1.08,
      purseDiscipline: 0.72,
      rolePriorities: { BAT: 1.12, WK: 1.15, ALL: 1.2, PACE: 1.35, SPIN: 1.0 },
      needsSummary:
        'Goes hard for strike fast bowlers and explosive Indian middle-order batters built for Wankhede’s true bounce.',
      voiceLines: {
        openingBid: [
          'Mumbai raises the paddle immediately — Wankhede firepower wanted!',
          'MI enters the fray with clear championship intent.',
        ],
        warEscalation: [
          'MI refuses to yield — going all-in for a cornerstone match-winner!',
          'Blue & Gold table stays locked in — fierce Wankhede ambition.',
        ],
        winReaction: [
          'Duniya Hila Denge! Huge signing for Mumbai!',
          'Precision strike at the MI auction table.',
        ],
        dropOut: ['MI taps out — keeping budget disciplined for frontline pace.'],
      },
    },
  },
  {
    id: 'RCB',
    name: 'Royal Challengers Bengaluru',
    shortName: 'RCB',
    city: 'Bengaluru',
    homeGround: 'M. Chinnaswamy Stadium',
    logoUrl: 'https://documents.iplt20.com/ipl/RCB/Logos/Logooutline/RCBoutline.png',
    primaryColor: '#D5152C',
    secondaryColor: '#111827',
    accentColor: '#F5B82E',
    textOnPrimary: '#FFFFFF',
    titles: [2025],
    persona: {
      codename: 'Bold & Fearless',
      archetype: 'Star Attraction & Chinnaswamy Pace',
      historicalAuctionDna:
        'Known for aggressive bids on marquee superstars (Kohli, Salt, Maxwell, Starc, Hazlewood) and hit-the-deck bowlers who survive Chinnaswamy’s short boundaries.',
      aggression: 1.15,
      marqueeHunger: 1.18,
      purseDiscipline: 0.6,
      rolePriorities: { BAT: 1.18, WK: 1.22, ALL: 1.18, PACE: 1.32, SPIN: 1.1 },
      needsSummary:
        'Aggressively chases box-office batting firepower, an explosive keeper-opener, and high-skill Chinnaswamy pace.',
      voiceLines: {
        openingBid: [
          'RCB wastes zero time — bold paddle straight up!',
          'Bengaluru enters the race with fearless energy!',
        ],
        warEscalation: [
          'RCB is driving this price sky-high! Chinnaswamy fireworks incoming!',
          'Ee Sala Cup Namde energy — Bengaluru refuses to back down!',
        ],
        winReaction: [
          'ROAR IN BENGALURU! A marquee weapon joins the Challengers!',
          'Massive strike by RCB — crowd-pleaser secured!',
        ],
        dropOut: ['RCB steps back smartly — keeping powder dry for pace spearheads.'],
      },
    },
  },
  {
    id: 'KKR',
    name: 'Kolkata Knight Riders',
    shortName: 'KKR',
    city: 'Kolkata',
    homeGround: 'Eden Gardens',
    logoUrl: 'https://documents.iplt20.com/ipl/KKR/Logos/Logooutline/KKRoutline.png',
    primaryColor: '#3A225D',
    secondaryColor: '#B3A123',
    accentColor: '#F5B82E',
    textOnPrimary: '#FFFFFF',
    titles: [2012, 2014, 2024],
    persona: {
      codename: 'Eden Enforcers',
      archetype: 'Mystery Spin & X-Factor Finishers',
      historicalAuctionDna:
        'Historically pays top dollar for rare T20 game-breakers (Starc, Cummins, Narine, Russell, Varun, Venkatesh), paired with aggressive powerplay openers.',
      aggression: 1.04,
      marqueeHunger: 1.06,
      purseDiscipline: 0.68,
      rolePriorities: { BAT: 1.1, WK: 1.15, ALL: 1.25, PACE: 1.2, SPIN: 1.22 },
      needsSummary:
        'Hunts high-impact all-rounders, mystery spinners, and fearless top-order strikers for Eden Gardens.',
      voiceLines: {
        openingBid: [
          'KKR lifts the purple paddle — hunting an X-factor match-winner!',
          'Kolkata joins the chase with defending-champion poise.',
        ],
        warEscalation: [
          'KKR refuses to let an elite T20 weapon slip away easily!',
          'Purple & Gold table is heating up — championship pedigree on display!',
        ],
        winReaction: [
          'Korbo Lorbo Jeetbo! KKR brings firepower to Eden Gardens!',
          'Clinical signing by Kolkata’s think tank.',
        ],
        dropOut: ['KKR bows out — saving crores for key multi-skill pieces.'],
      },
    },
  },
  {
    id: 'SRH',
    name: 'Sunrisers Hyderabad',
    shortName: 'SRH',
    city: 'Hyderabad',
    homeGround: 'Rajiv Gandhi Intl. Stadium (Uppal)',
    logoUrl: 'https://documents.iplt20.com/ipl/SRH/Logos/Logooutline/SRHoutline.png',
    primaryColor: '#FF822A',
    secondaryColor: '#1C1C1C',
    accentColor: '#FFB347',
    textOnPrimary: '#0B1220',
    titles: [2016],
    persona: {
      codename: 'Orange Army Blitz',
      archetype: 'Ultra-Aggressive Batting & Strike Pace',
      historicalAuctionDna:
        'Built around fearless 250+ powerplay batting (Head, Abhishek, Klaasen) and captaincy-caliber pace leaders (Cummins, Bhuvi, Shami, Natarajan).',
      aggression: 1.06,
      marqueeHunger: 1.08,
      purseDiscipline: 0.68,
      rolePriorities: { BAT: 1.22, WK: 1.1, ALL: 1.1, PACE: 1.28, SPIN: 1.12 },
      needsSummary:
        'Targets ultra-aggressive powerplay batters and frontline seamers who take wickets up front and at the death.',
      voiceLines: {
        openingBid: [
          'SRH enters immediately — Orange Army wants high-tempo firepower!',
          'Hyderabad raises the paddle with bold intent.',
        ],
        warEscalation: [
          'SRH isn’t backing down! Intense bidding war at the Orange Army desk!',
          'Hyderabad pushes the bid higher — refusing to blink!',
        ],
        winReaction: [
          'RISE UP! SRH lands a massive powerhouse signing!',
          'Loud cheers at the Orange Army table!',
        ],
        dropOut: ['SRH shakes head — saving purse for Indian bowling spearheads.'],
      },
    },
  },
  {
    id: 'DC',
    name: 'Delhi Capitals',
    shortName: 'DC',
    city: 'New Delhi',
    homeGround: 'Arun Jaitley Stadium',
    logoUrl: 'https://documents.iplt20.com/ipl/DC/Logos/LogoOutline/DCoutline.png',
    primaryColor: '#004C93',
    secondaryColor: '#EF1B23',
    accentColor: '#60A5FA',
    textOnPrimary: '#FFFFFF',
    titles: [],
    persona: {
      codename: 'Capital Disruptors',
      archetype: 'Bid-Drivers & Young Indian Core',
      historicalAuctionDna:
        'Famous for driving up prices on marquee Indian stars (Pant, KL Rahul, Shreyas, Axar, Kuldeep) and explosive Kotla six-hitters (JFM, Stubbs, Brook).',
      aggression: 1.14,
      marqueeHunger: 1.14,
      purseDiscipline: 0.62,
      rolePriorities: { BAT: 1.2, WK: 1.18, ALL: 1.12, PACE: 1.22, SPIN: 1.05 },
      needsSummary:
        'Plays aggressively for Indian leadership options, dynamic Kotla boundary-hitters, and left-arm death pace.',
      voiceLines: {
        openingBid: [
          'DC flashes the paddle right away — classic Delhi aggression!',
          'Delhi Capitals jump straight into the bidding!',
        ],
        warEscalation: [
          'DC is relentless! Driving rivals deep into their purses!',
          'Capitals want this star badly — rapid-fire bidding at the DC desk!',
        ],
        winReaction: [
          'ROAR MACHA! Delhi Capitals pull off a blockbuster signing!',
          'Kotla is going to love this pick — DC seals the deal!',
        ],
        dropOut: ['Delhi walks away after pushing the price way up!'],
      },
    },
  },
  {
    id: 'GT',
    name: 'Gujarat Titans',
    shortName: 'GT',
    city: 'Ahmedabad',
    homeGround: 'Narendra Modi Stadium',
    logoUrl: 'https://documents.iplt20.com/ipl/GT/Logos/Logooutline/GToutline.png',
    primaryColor: '#1B2133',
    secondaryColor: '#B89B5E',
    accentColor: '#E2C07D',
    textOnPrimary: '#FFFFFF',
    titles: [2022],
    persona: {
      codename: 'Titans of Pace & Balance',
      archetype: 'Bowling-First Spine & Clinical Finishers',
      historicalAuctionDna:
        'Champions of pragmatic bowling-led squads: invests heavily in elite pace trios (Shami, Siraj, Rabada, Prasidh) plus world-class spin (Rashid) and calm top-order class (Gill, Buttler).',
      aggression: 0.98,
      marqueeHunger: 1.02,
      purseDiscipline: 0.74,
      rolePriorities: { BAT: 1.08, WK: 1.15, ALL: 1.12, PACE: 1.34, SPIN: 1.18 },
      needsSummary:
        'Builds a 3-prong fast bowling battery for Ahmedabad’s bounce alongside reliable top-order run machines.',
      voiceLines: {
        openingBid: [
          'Gujarat Titans enter calmly — targeting clinical match-winners.',
          'GT raises the paddle — looking for an Aava De cornerstone.',
        ],
        warEscalation: [
          'GT stays locked in! They value elite bowling & balance above all.',
          'Titans refuse to yield — clinical auction battle!',
        ],
        winReaction: [
          'Aava De! Gujarat Titans snap up a world-class weapon!',
          'Balanced, ruthless, effective — classic GT auction strike.',
        ],
        dropOut: ['GT pulls out cleanly — staying disciplined on valuation.'],
      },
    },
  },
  {
    id: 'LSG',
    name: 'Lucknow Super Giants',
    shortName: 'LSG',
    city: 'Lucknow',
    homeGround: 'Ekana Cricket Stadium',
    logoUrl: 'https://documents.iplt20.com/ipl/LSG/Logos/Logooutline/LSGoutline.png',
    primaryColor: '#0057E2',
    secondaryColor: '#F37021',
    accentColor: '#22D3EE',
    textOnPrimary: '#FFFFFF',
    titles: [],
    persona: {
      codename: 'Super Giant Statement',
      archetype: 'Marquee Record-Breakers & Ekana Tactics',
      historicalAuctionDna:
        'Not afraid of blockbuster prices for elite captains/keepers (Pant ₹27Cr, Pooran ₹16Cr) and express pace + middle-overs wrist spin suited for Ekana.',
      aggression: 1.08,
      marqueeHunger: 1.24,
      purseDiscipline: 0.64,
      rolePriorities: { BAT: 1.15, WK: 1.2, ALL: 1.18, PACE: 1.2, SPIN: 1.1 },
      needsSummary:
        'Hunts a franchise-defining marquee leader, explosive overseas finishers, and high-pace Indian seamers.',
      voiceLines: {
        openingBid: [
          'LSG table leans forward — Lucknow wants a statement signing!',
          'Super Giants join early with bold marquee intent.',
        ],
        warEscalation: [
          'LSG IS GOING BIG! Record-breaking ambition at the Lucknow desk!',
          'Super Giants won’t back off — they want this centerpiece!',
        ],
        winReaction: [
          'BLOCKBUSTER! Lucknow Super Giants land a colossal star!',
          'Ab Apni Baari Hai! Massive roar from the LSG camp!',
        ],
        dropOut: ['LSG steps aside — preserving crores for top marquee targets.'],
      },
    },
  },
  {
    id: 'PBKS',
    name: 'Punjab Kings',
    shortName: 'PBKS',
    city: 'Mullanpur / Mohali',
    homeGround: 'Maharaja Yadavindra Singh Stadium',
    logoUrl: 'https://documents.iplt20.com/ipl/PBKS/Logos/Logooutline/PBKSoutline.png',
    primaryColor: '#DD1F2D',
    secondaryColor: '#D7B56D',
    accentColor: '#FDE047',
    textOnPrimary: '#FFFFFF',
    titles: [],
    persona: {
      codename: 'Kings of Firepower',
      archetype: 'Aggressive Marquee Spenders & All-Rounders',
      historicalAuctionDna:
        'Historically among the boldest auction bidders (Shreyas ₹26.75Cr, Curran ₹18.5Cr, Arshdeep ₹18Cr, Chahal ₹18Cr, Stoinis, Maxwell). Loves power all-rounders & Indian pace.',
      aggression: 1.18,
      marqueeHunger: 1.22,
      purseDiscipline: 0.56,
      rolePriorities: { BAT: 1.18, WK: 1.1, ALL: 1.28, PACE: 1.22, SPIN: 1.15 },
      needsSummary:
        'Pushes rivals hard in marquee rounds to secure a proven captain, left-arm death pace, and six-hitting all-rounders.',
      voiceLines: {
        openingBid: [
          'PBKS raises the red paddle immediately — aggressive Kings intent!',
          'Punjab enters the bidding war early and fearless!',
        ],
        warEscalation: [
          'PBKS REFUSES TO BACK DOWN! Punjab is flexing at the auction table!',
          'Kings want their superstar — intense paddle duel!',
        ],
        winReaction: [
          'Sadda Punjab! A monumental coup for the Kings!',
          'Punjab Kings stamp authority on the mega auction!',
        ],
        dropOut: ['PBKS surprisingly passes — picking their battles carefully!'],
      },
    },
  },
  {
    id: 'RR',
    name: 'Rajasthan Royals',
    shortName: 'RR',
    city: 'Jaipur',
    homeGround: 'Sawai Mansingh Stadium',
    logoUrl: 'https://documents.iplt20.com/ipl/RR/Logos/Logooutline/RRoutline.png',
    primaryColor: '#EA1A85',
    secondaryColor: '#254AA5',
    accentColor: '#F472B6',
    textOnPrimary: '#FFFFFF',
    titles: [2008],
    persona: {
      codename: 'Moneyball Royals',
      archetype: 'Analytics Value Snipers & Youth Scouts',
      historicalAuctionDna:
        'Analytical, disciplined franchise: values elite spin twins (Chahal/Ashwin/Hasaranga), new-ball swing (Boult/Archer), and fearless young Indian openers (Jaiswal, Samson, Suryavanshi).',
      aggression: 0.9,
      marqueeHunger: 0.88,
      purseDiscipline: 0.82,
      rolePriorities: { BAT: 1.12, WK: 1.1, ALL: 1.05, PACE: 1.25, SPIN: 1.28 },
      needsSummary:
        'Relies on Moneyball efficiency — targets high-ROI bowlers, wrist-spinners, and high-upside Indian batting stars.',
      voiceLines: {
        openingBid: [
          'Rajasthan Royals make a calculated Moneyball opening bid.',
          'Pink City enters selectively with analytics backing.',
        ],
        warEscalation: [
          'RR stretches the budget! Analytics must love this player’s match-up value!',
          'Royals hanging in — refusing to fold easily!',
        ],
        winReaction: [
          'Halla Bol! Smart, high-value acquisition for Rajasthan!',
          'Precision Moneyball strike by the Royals!',
        ],
        dropOut: ['RR steps back cleanly — discipline beats overpaying.'],
      },
    },
  },
];

export const FRANCHISE_MAP: Record<TeamId, FranchiseConfig> = FRANCHISES.reduce(
  (acc, f) => {
    acc[f.id] = f;
    return acc;
  },
  {} as Record<TeamId, FranchiseConfig>
);
