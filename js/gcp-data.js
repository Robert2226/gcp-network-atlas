/**
 * Public Google Cloud Regions, Public Google Data Center Campuses &
 * Publicly Named Google Subsea Cable Systems.
 *
 * STRICTLY uses publicly disclosed city/metro locations — NO street addresses
 * or internal cluster topologies.
 * Sources:
 *   - https://cloud.google.com/compute/docs/regions-zones
 *   - https://datacenters.google/locations/
 *   - https://cloud.google.com/blog/products/infrastructure
 */

export const CONTINENTS = {
  NA: { label: 'North America', color: '#4285F4' },
  SA: { label: 'South America', color: '#34A853' },
  EU: { label: 'Europe', color: '#38BDF8' },
  MEA: { label: 'Middle East & Africa', color: '#FBBC05' },
  APAC: { label: 'Asia-Pacific', color: '#EA4335' }
};

export const GCP_REGIONS = [
  // North America
  {
    id: 'us-west1',
    city: 'The Dalles, Oregon',
    country: 'USA',
    continent: 'NA',
    lat: 45.5946,
    lng: -121.1787,
    zones: ['us-west1-a', 'us-west1-b', 'us-west1-c'],
    hub: true,
    note: 'Pacific Northwest flagship region along the Columbia River; strong low-carbon hydroelectric grid profile in public disclosures.'
  },
  {
    id: 'us-west2',
    city: 'Los Angeles, California',
    country: 'USA',
    continent: 'NA',
    lat: 34.0522,
    lng: -118.2437,
    zones: ['us-west2-a', 'us-west2-b', 'us-west2-c'],
    hub: false,
    note: 'Low-latency metro region serving Southern California and trans-Pacific cable gateways.'
  },
  {
    id: 'us-central1',
    city: 'Council Bluffs, Iowa',
    country: 'USA',
    continent: 'NA',
    lat: 41.2619,
    lng: -95.8608,
    zones: ['us-central1-a', 'us-central1-b', 'us-central1-c', 'us-central1-f'],
    hub: true,
    note: 'Central US core region with 4 standard zones; popular default for balanced US-wide latency.'
  },
  {
    id: 'us-south1',
    city: 'Dallas, Texas',
    country: 'USA',
    continent: 'NA',
    lat: 32.7767,
    lng: -96.7970,
    zones: ['us-south1-a', 'us-south1-b', 'us-south1-c'],
    hub: false,
    note: 'South-central US region serving Texas enterprise workloads and Gulf connectivity.'
  },
  {
    id: 'us-east1',
    city: 'Moncks Corner, South Carolina',
    country: 'USA',
    continent: 'NA',
    lat: 33.1960,
    lng: -80.0131,
    zones: ['us-east1-b', 'us-east1-c', 'us-east1-d'],
    hub: true,
    note: 'Long-running East Coast region using zone suffixes b, c, and d; common dual-region partner.'
  },
  {
    id: 'us-east4',
    city: 'Ashburn, Virginia',
    country: 'USA',
    continent: 'NA',
    lat: 39.0438,
    lng: -77.4874,
    zones: ['us-east4-a', 'us-east4-b', 'us-east4-c'],
    hub: true,
    note: 'Northern Virginia hub near major East Coast internet exchanges and transatlantic fiber corridors.'
  },
  {
    id: 'northamerica-northeast1',
    city: 'Montréal, Québec',
    country: 'Canada',
    continent: 'NA',
    lat: 45.5017,
    lng: -73.5673,
    zones: ['northamerica-northeast1-a', 'northamerica-northeast1-b', 'northamerica-northeast1-c'],
    hub: false,
    note: 'Eastern Canada region supporting Canadian data residency on Québec’s hydro-rich grid.'
  },

  // South America
  {
    id: 'southamerica-east1',
    city: 'São Paulo',
    country: 'Brazil',
    continent: 'SA',
    lat: -23.5505,
    lng: -46.6333,
    zones: ['southamerica-east1-a', 'southamerica-east1-b', 'southamerica-east1-c'],
    hub: true,
    note: 'Primary South American cloud hub linked to North America via Atlantic subsea cable systems.'
  },

  // Europe
  {
    id: 'europe-west1',
    city: 'St. Ghislain',
    country: 'Belgium',
    continent: 'EU',
    lat: 50.4494,
    lng: 3.8186,
    zones: ['europe-west1-b', 'europe-west1-c', 'europe-west1-d'],
    hub: true,
    note: 'Core Western Europe hub (zones b, c, d) positioned at major European fiber crossroads.'
  },
  {
    id: 'europe-west2',
    city: 'London',
    country: 'United Kingdom',
    continent: 'EU',
    lat: 51.5074,
    lng: -0.1278,
    zones: ['europe-west2-a', 'europe-west2-b', 'europe-west2-c'],
    hub: false,
    note: 'UK region serving London low-latency workloads and transatlantic interconnectivity.'
  },
  {
    id: 'europe-west3',
    city: 'Frankfurt',
    country: 'Germany',
    continent: 'EU',
    lat: 50.1109,
    lng: 8.6821,
    zones: ['europe-west3-a', 'europe-west3-b', 'europe-west3-c'],
    hub: false,
    note: 'Central European metro region near major continental internet exchange peering hubs.'
  },
  {
    id: 'europe-west4',
    city: 'Eemshaven',
    country: 'Netherlands',
    continent: 'EU',
    lat: 53.4480,
    lng: 6.8270,
    zones: ['europe-west4-a', 'europe-west4-b', 'europe-west4-c'],
    hub: true,
    note: 'Northern Netherlands coastal region publicly highlighted for wind energy sourcing.'
  },
  {
    id: 'europe-north1',
    city: 'Hamina',
    country: 'Finland',
    continent: 'EU',
    lat: 60.5693,
    lng: 27.1979,
    zones: ['europe-north1-a', 'europe-north1-b', 'europe-north1-c'],
    hub: false,
    note: 'Nordic region publicly known for Gulf of Finland seawater cooling and heat recovery.'
  },

  // Middle East & Africa
  {
    id: 'me-west1',
    city: 'Tel Aviv',
    country: 'Israel',
    continent: 'MEA',
    lat: 32.0853,
    lng: 34.7818,
    zones: ['me-west1-a', 'me-west1-b', 'me-west1-c'],
    hub: false,
    note: 'Eastern Mediterranean region bridging European, Middle Eastern, and South Asian pathways.'
  },
  {
    id: 'africa-south1',
    city: 'Johannesburg',
    country: 'South Africa',
    continent: 'MEA',
    lat: -26.2041,
    lng: 28.0473,
    zones: ['africa-south1-a', 'africa-south1-b', 'africa-south1-c'],
    hub: true,
    note: 'First Google Cloud region in Africa, reducing latency for regional mobile and enterprise traffic.'
  },

  // Asia-Pacific
  {
    id: 'asia-south1',
    city: 'Mumbai',
    country: 'India',
    continent: 'APAC',
    lat: 19.0760,
    lng: 72.8777,
    zones: ['asia-south1-a', 'asia-south1-b', 'asia-south1-c'],
    hub: false,
    note: 'Western India gateway region connected to major Indian Ocean subsea cable ecosystems.'
  },
  {
    id: 'asia-east1',
    city: 'Changhua County',
    country: 'Taiwan',
    continent: 'APAC',
    lat: 24.0518,
    lng: 120.5161,
    zones: ['asia-east1-a', 'asia-east1-b', 'asia-east1-c'],
    hub: true,
    note: 'Long-standing APAC core region with trans-Pacific fiber links to North America.'
  },
  {
    id: 'asia-east2',
    city: 'Hong Kong',
    country: 'Hong Kong',
    continent: 'APAC',
    lat: 22.3193,
    lng: 114.1694,
    zones: ['asia-east2-a', 'asia-east2-b', 'asia-east2-c'],
    hub: false,
    note: 'High-density peering hub linking Greater China and Southeast Asian workloads.'
  },
  {
    id: 'asia-northeast1',
    city: 'Tokyo',
    country: 'Japan',
    continent: 'APAC',
    lat: 35.6762,
    lng: 139.6503,
    zones: ['asia-northeast1-a', 'asia-northeast1-b', 'asia-northeast1-c'],
    hub: true,
    note: 'Major Northeast Asia hub anchoring Pacific subsea cables toward Oregon and Canada.'
  },
  {
    id: 'asia-southeast1',
    city: 'Jurong West',
    country: 'Singapore',
    continent: 'APAC',
    lat: 1.3404,
    lng: 103.7090,
    zones: ['asia-southeast1-a', 'asia-southeast1-b', 'asia-southeast1-c'],
    hub: true,
    note: 'Southeast Asia connectivity nexus linking India, Australia, Hong Kong, and Taiwan.'
  },
  {
    id: 'australia-southeast1',
    city: 'Sydney',
    country: 'Australia',
    continent: 'APAC',
    lat: -33.8688,
    lng: 151.2093,
    zones: ['australia-southeast1-a', 'australia-southeast1-b', 'australia-southeast1-c'],
    hub: false,
    note: 'Primary Oceania region linked across the Pacific to North America and northwest to Singapore.'
  }
];

/**
 * Publicly disclosed Google Data Center campuses / metro sites.
 * Coordinates are city/metro centroids ONLY (offset slightly when paired directly
 * with a Cloud Region marker so both pins remain clickable on the map).
 */
export const GOOGLE_DATA_CENTERS = [
  // North America
  {
    id: 'dc-the-dalles',
    name: 'The Dalles Campus',
    city: 'The Dalles, Oregon',
    country: 'USA',
    continent: 'NA',
    lat: 45.68,
    lng: -120.88,
    status: 'Operational',
    pairedRegion: 'us-west1',
    siteType: 'Google-Owned Campus',
    highlight: 'Google’s first owned data center location along the Columbia River, powered in a hydro-rich region.'
  },
  {
    id: 'dc-council-bluffs',
    name: 'Council Bluffs Campus',
    city: 'Council Bluffs, Iowa',
    country: 'USA',
    continent: 'NA',
    lat: 41.36,
    lng: -95.48,
    status: 'Operational',
    pairedRegion: 'us-central1',
    siteType: 'Google-Owned Campus',
    highlight: 'One of Google’s largest US data center campuses anchoring Midwest infrastructure.'
  },
  {
    id: 'dc-omaha',
    name: 'Omaha / Papillion Metro',
    city: 'Omaha & Papillion, Nebraska',
    country: 'USA',
    continent: 'NA',
    lat: 41.15,
    lng: -96.05,
    status: 'Operational',
    pairedRegion: 'us-central1',
    siteType: 'Metro Site',
    highlight: 'Nearby Nebraska metro sites complementing Council Bluffs across the Missouri River.'
  },
  {
    id: 'dc-berkeley-sc',
    name: 'Berkeley County Campus',
    city: 'Moncks Corner, South Carolina',
    country: 'USA',
    continent: 'NA',
    lat: 33.30,
    lng: -79.72,
    status: 'Operational',
    pairedRegion: 'us-east1',
    siteType: 'Google-Owned Campus',
    highlight: 'Major Southeast US campus serving the us-east1 Cloud region footprint.'
  },
  {
    id: 'dc-loudoun-va',
    name: 'Loudoun County Metro',
    city: 'Loudoun County, Virginia',
    country: 'USA',
    continent: 'NA',
    lat: 39.18,
    lng: -77.18,
    status: 'Operational',
    pairedRegion: 'us-east4',
    siteType: 'Metro Site',
    highlight: 'Northern Virginia campus cluster near major East Coast fiber & internet exchanges.'
  },
  {
    id: 'dc-lenoir-nc',
    name: 'Lenoir Campus',
    city: 'Lenoir, North Carolina',
    country: 'USA',
    continent: 'NA',
    lat: 35.9140,
    lng: -81.5390,
    status: 'Operational',
    pairedRegion: 'us-east1',
    siteType: 'Google-Owned Campus',
    highlight: 'Foothills North Carolina data center campus supporting East Coast compute capacity.'
  },
  {
    id: 'dc-douglas-ga',
    name: 'Douglas County Campus',
    city: 'Douglas County, Georgia',
    country: 'USA',
    continent: 'NA',
    lat: 33.7490,
    lng: -84.7490,
    status: 'Operational',
    pairedRegion: null,
    siteType: 'Google-Owned Campus',
    highlight: 'Atlanta-area campus recognized for community partnerships and regional connectivity.'
  },
  {
    id: 'dc-pryor-ok',
    name: 'Mayes County Campus',
    city: 'Pryor, Oklahoma',
    country: 'USA',
    continent: 'NA',
    lat: 36.3084,
    lng: -95.3169,
    status: 'Operational',
    pairedRegion: null,
    siteType: 'Google-Owned Campus',
    highlight: 'Mid-America campus located inside MidAmerica Industrial Park in northeastern Oklahoma.'
  },
  {
    id: 'dc-midlothian-tx',
    name: 'Midlothian Campus',
    city: 'Midlothian, Texas',
    country: 'USA',
    continent: 'NA',
    lat: 32.4824,
    lng: -96.9945,
    status: 'Operational',
    pairedRegion: 'us-south1',
    siteType: 'Google-Owned Campus',
    highlight: 'Dallas–Fort Worth metro campus serving south-central US infrastructure.'
  },
  {
    id: 'dc-new-albany-oh',
    name: 'New Albany / Columbus Metro',
    city: 'New Albany & Columbus, Ohio',
    country: 'USA',
    continent: 'NA',
    lat: 40.0812,
    lng: -82.8088,
    status: 'Operational',
    pairedRegion: null,
    siteType: 'Metro Site',
    highlight: 'Central Ohio campus area spanning New Albany, Columbus, and Lancaster public sites.'
  },
  {
    id: 'dc-henderson-nv',
    name: 'Henderson / Storey County',
    city: 'Nevada',
    country: 'USA',
    continent: 'NA',
    lat: 36.0395,
    lng: -114.9817,
    status: 'Operational',
    pairedRegion: 'us-west2',
    siteType: 'Google-Owned Campus',
    highlight: 'Southwest US campus footprint in southern Nevada (alongside northern Nevada land).'
  },

  // South America
  {
    id: 'dc-quilicura',
    name: 'Quilicura Campus',
    city: 'Quilicura (Santiago)',
    country: 'Chile',
    continent: 'SA',
    lat: -33.3636,
    lng: -70.7289,
    status: 'Operational',
    pairedRegion: null,
    siteType: 'Google-Owned Campus',
    highlight: 'Google’s first South American data center, linked north via the Curie subsea cable.'
  },
  {
    id: 'dc-canelones',
    name: 'Canelones Site',
    city: 'Canelones',
    country: 'Uruguay',
    continent: 'SA',
    lat: -34.5228,
    lng: -56.2778,
    status: 'In Development',
    pairedRegion: null,
    siteType: 'Metro Site',
    highlight: 'Publicly announced South American data center development serving regional growth.'
  },

  // Europe
  {
    id: 'dc-st-ghislain',
    name: 'St. Ghislain Campus',
    city: 'St. Ghislain',
    country: 'Belgium',
    continent: 'EU',
    lat: 50.56,
    lng: 4.18,
    status: 'Operational',
    pairedRegion: 'europe-west1',
    siteType: 'Google-Owned Campus',
    highlight: 'Early continental European campus publicly known for using recycled canal water for cooling.'
  },
  {
    id: 'dc-eemshaven',
    name: 'Eemshaven Campus',
    city: 'Eemshaven',
    country: 'Netherlands',
    continent: 'EU',
    lat: 53.55,
    lng: 7.20,
    status: 'Operational',
    pairedRegion: 'europe-west4',
    siteType: 'Google-Owned Campus',
    highlight: 'Major coastal Netherlands hub integrated with regional wind power and water recycling.'
  },
  {
    id: 'dc-middenmeer',
    name: 'Middenmeer Campus',
    city: 'Middenmeer',
    country: 'Netherlands',
    continent: 'EU',
    lat: 52.8058,
    lng: 4.9560,
    status: 'Operational',
    pairedRegion: 'europe-west4',
    siteType: 'Google-Owned Campus',
    highlight: 'Additional Dutch data center campus supporting European cloud & core services.'
  },
  {
    id: 'dc-hamina',
    name: 'Hamina Campus',
    city: 'Hamina',
    country: 'Finland',
    continent: 'EU',
    lat: 60.68,
    lng: 27.62,
    status: 'Operational',
    pairedRegion: 'europe-north1',
    siteType: 'Google-Owned Campus',
    highlight: 'Converted paper mill on the Gulf of Finland using seawater cooling and heat recovery.'
  },
  {
    id: 'dc-dublin',
    name: 'Dublin Campus',
    city: 'Dublin',
    country: 'Ireland',
    continent: 'EU',
    lat: 53.3498,
    lng: -6.2603,
    status: 'Operational',
    pairedRegion: 'europe-west2',
    siteType: 'Google-Owned Campus',
    highlight: 'European hub campus recognized for efficient air-cooling design in Ireland’s climate.'
  },
  {
    id: 'dc-fredericia',
    name: 'Fredericia Campus',
    city: 'Fredericia',
    country: 'Denmark',
    continent: 'EU',
    lat: 55.5657,
    lng: 9.7526,
    status: 'Operational',
    pairedRegion: null,
    siteType: 'Google-Owned Campus',
    highlight: 'Jutland campus supporting Nordic and Northern European renewable-matched capacity.'
  },
  {
    id: 'dc-hanau',
    name: 'Hanau Campus',
    city: 'Hanau (Frankfurt Metro)',
    country: 'Germany',
    continent: 'EU',
    lat: 50.1328,
    lng: 8.9169,
    status: 'Operational',
    pairedRegion: 'europe-west3',
    siteType: 'Metro Site',
    highlight: 'German campus near Frankfurt complementing the europe-west3 Cloud region.'
  },
  {
    id: 'dc-waltham-cross',
    name: 'Waltham Cross Site',
    city: 'Waltham Cross (London Metro)',
    country: 'United Kingdom',
    continent: 'EU',
    lat: 51.6869,
    lng: -0.0329,
    status: 'In Development',
    pairedRegion: 'europe-west2',
    siteType: 'Metro Site',
    highlight: 'Publicly announced UK data center campus just north of London.'
  },

  // Asia-Pacific
  {
    id: 'dc-changhua',
    name: 'Changhua County Campus',
    city: 'Changhua County',
    country: 'Taiwan',
    continent: 'APAC',
    lat: 24.22,
    lng: 120.88,
    status: 'Operational',
    pairedRegion: 'asia-east1',
    siteType: 'Google-Owned Campus',
    highlight: 'Flagship Asia campus supporting regional cloud & consumer services.'
  },
  {
    id: 'dc-inzai',
    name: 'Inzai Campus',
    city: 'Inzai (Tokyo Metro)',
    country: 'Japan',
    continent: 'APAC',
    lat: 35.8317,
    lng: 140.1456,
    status: 'Operational',
    pairedRegion: 'asia-northeast1',
    siteType: 'Google-Owned Campus',
    highlight: 'Google’s first owned data center campus in Japan, serving the greater Tokyo metro.'
  },
  {
    id: 'dc-singapore',
    name: 'Jurong West Campus',
    city: 'Singapore',
    country: 'Singapore',
    continent: 'APAC',
    lat: 1.50,
    lng: 103.85,
    status: 'Operational',
    pairedRegion: 'asia-southeast1',
    siteType: 'Google-Owned Campus',
    highlight: 'Tropical high-efficiency multi-story campus anchoring Southeast Asia connectivity.'
  },
  {
    id: 'dc-selangor',
    name: 'Selangor Site',
    city: 'Selangor (Kuala Lumpur Metro)',
    country: 'Malaysia',
    continent: 'APAC',
    lat: 3.1390,
    lng: 101.6869,
    status: 'In Development',
    pairedRegion: null,
    siteType: 'Metro Site',
    highlight: 'Publicly announced Southeast Asia data center campus project in Malaysia.'
  }
];

/**
 * Publicly named Google-owned or Google-backed subsea & hybrid cable systems.
 * Waypoints are conceptual oceanic corridors (NOT exact marine survey paths).
 */
export const SUBSEA_CABLES = [
  {
    id: 'cable-dunant',
    name: 'Dunant',
    color: '#38bdf8',
    status: 'In Service',
    routeSummary: 'Virginia Beach, USA ↔ Saint-Hilaire-de-Riez, France',
    waypoints: [[36.85, -75.98], [40.2, -52.0], [45.0, -25.0], [46.72, -1.94]],
    note: 'Google’s first private transatlantic subsea cable, pioneering Space Division Multiplexing (SDM) for massive capacity.'
  },
  {
    id: 'cable-grace-hopper',
    name: 'Grace Hopper',
    color: '#818cf8',
    status: 'In Service',
    routeSummary: 'New York, USA ↔ Bude, UK & Bilbao, Spain',
    waypoints: [[40.76, -73.0], [46.5, -46.0], [50.2, -18.0], [50.83, -4.55]],
    branchWaypoints: [[50.2, -18.0], [46.8, -10.5], [43.36, -2.93]],
    note: 'Private transatlantic cable named after computer scientist Grace Hopper; links US, UK, and Spain with optical switching.'
  },
  {
    id: 'cable-nuvem',
    name: 'Nuvem',
    color: '#60a5fa',
    status: 'In Development',
    routeSummary: 'South Carolina, USA ↔ Bermuda ↔ Portugal',
    waypoints: [[33.68, -78.88], [32.3, -64.78], [36.2, -36.0], [39.5, -9.14]],
    note: 'Transatlantic route providing Bermuda’s first direct transatlantic fiber link between Portugal and the US East Coast.'
  },
  {
    id: 'cable-curie',
    name: 'Curie',
    color: '#34d399',
    status: 'In Service',
    routeSummary: 'Los Angeles, USA ↔ Panama ↔ Valparaíso, Chile',
    waypoints: [[33.75, -118.2], [22.0, -110.5], [10.0, -88.0], [8.98, -79.52], [-10.0, -80.5], [-33.05, -71.61]],
    note: 'Google’s first wholly owned private international subsea cable, connecting US West Coast to South America.'
  },
  {
    id: 'cable-firmina',
    name: 'Firmina',
    color: '#22c55e',
    status: 'In Service',
    routeSummary: 'US East Coast ↔ Brazil ↔ Uruguay ↔ Argentina',
    waypoints: [[33.68, -78.88], [22.0, -56.0], [2.0, -40.0], [-14.0, -35.5], [-24.0, -46.3], [-34.9, -56.1], [-36.47, -56.69]],
    note: 'Open cable system built to run from a single power source at either end if needed; named after Brazilian abolitionist Maria Firmina dos Reis.'
  },
  {
    id: 'cable-equiano',
    name: 'Equiano',
    color: '#fbbc05',
    status: 'In Service',
    routeSummary: 'Lisbon, Portugal ↔ West Africa ↔ Cape Town, South Africa',
    waypoints: [[38.72, -9.14], [24.0, -19.5], [8.0, -16.0], [2.5, -4.0], [-6.0, 6.0], [-20.0, 9.5], [-33.92, 18.42]],
    note: 'Private subsea cable running down Africa’s Atlantic coast (with branching units including Nigeria) to expand regional capacity.'
  },
  {
    id: 'cable-topaz',
    name: 'Topaz',
    color: '#f87171',
    status: 'In Service',
    routeSummary: 'Japan (Mie & Ibaraki) ↔ British Columbia, Canada',
    waypoints: [[35.5, 140.6], [42.0, 165.0], [47.5, -165.0], [48.5, -138.0], [49.25, -124.8]],
    note: 'First subsea cable connecting Canada and Asia directly across the northern Pacific corridor.'
  },
  {
    id: 'cable-umoja',
    name: 'Umoja',
    color: '#fb923c',
    status: 'In Development',
    routeSummary: 'Kenya ↔ East/Southern Africa (terrestrial) ↔ Western Australia',
    waypoints: [[-1.29, 36.82], [-6.8, 34.0], [-15.4, 28.3], [-26.2, 28.05], [-33.0, 48.0], [-34.5, 82.0], [-31.95, 115.86]],
    note: 'First fiber route directly linking Africa and Australia (terrestrial backbone across Africa + subsea across the Indian Ocean).'
  }
];

/**
 * Conceptual inter-region backbone routes (high-level illustration).
 */
export const BACKBONE_ROUTES = [
  ['us-west1', 'us-central1'],
  ['us-west1', 'us-west2'],
  ['us-west2', 'us-south1'],
  ['us-central1', 'us-east4'],
  ['us-central1', 'us-south1'],
  ['us-south1', 'us-east1'],
  ['us-east1', 'us-east4'],
  ['us-east4', 'northamerica-northeast1'],
  ['us-east1', 'southamerica-east1'],
  ['us-east4', 'europe-west2'],
  ['us-east4', 'europe-west1'],
  ['europe-west2', 'europe-west1'],
  ['europe-west1', 'europe-west4'],
  ['europe-west1', 'europe-west3'],
  ['europe-west4', 'europe-north1'],
  ['europe-west3', 'me-west1'],
  ['europe-west2', 'africa-south1'],
  ['me-west1', 'asia-south1'],
  ['asia-south1', 'asia-southeast1'],
  ['asia-southeast1', 'australia-southeast1'],
  ['asia-southeast1', 'asia-east2'],
  ['asia-east2', 'asia-east1'],
  ['asia-east1', 'asia-northeast1'],
  ['asia-northeast1', 'us-west1'],
  ['asia-east1', 'us-west2'],
  ['australia-southeast1', 'us-west2']
];

export const HIERARCHY_LAYERS = [
  {
    level: '1. Global Backbone & Subsea Cables',
    code: 'global',
    color: '#4285F4',
    summary: 'Google’s private software-defined fiber network and subsea cables (Dunant, Curie, Topaz, Equiano, etc.) link continents and 100+ edge Points of Presence (PoPs).',
    example: 'Cloud Load Balancing (Global) · Cloud CDN · Subsea Cable Systems'
  },
  {
    level: '2. Region',
    code: 'us-west1',
    color: '#38BDF8',
    summary: 'An independent geographic area (typically metro-sized) composed of multiple isolated zones. Data residency, compliance, and regional VPC subnets are scoped here.',
    example: 'us-west1 (Oregon) · europe-west4 (Netherlands) · asia-northeast1 (Tokyo)'
  },
  {
    level: '3. Zone (Failure Domain)',
    code: 'us-west1-a',
    color: '#34A853',
    summary: 'A deployment area inside a region with independent power, cooling, and networking. Spreading workloads across 3 zones survives a single-zone outage.',
    example: 'us-west1-a, us-west1-b, us-west1-c'
  },
  {
    level: '4. Cluster (Compute Fabric)',
    code: 'cluster-fabric',
    color: '#FBBC05',
    summary: 'Inside each zone, servers are grouped into physical clusters managed by Borg — scheduling Compute Engine VMs, GKE nodes, and storage.',
    example: 'Internal scheduling domain (exact internal topology is not public)'
  },
  {
    level: '5. Data Center Campus / Metro Site',
    code: 'dc-campus',
    color: '#F59E0B',
    summary: 'Large-scale facilities housing custom servers, Jupiter optical fabric, redundant power, and cooling (e.g., canal water in St. Ghislain, seawater in Hamina).',
    example: 'Public city/metro names only (street addresses are never mapped)'
  },
  {
    level: '6. Your Workload (VM / Pod / Service)',
    code: 'workload',
    color: '#EA4335',
    summary: 'Where your applications run: Compute Engine VMs, GKE pods, Cloud Run containers, or Firestore databases replicated across zones or regions.',
    example: 'Regional GKE cluster spanning 3 zones · Multi-region Cloud Storage'
  }
];

export function haversineKm(a, b) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function estimateFiberRttMs(a, b) {
  if (a.id === b.id) return 1;
  const km = haversineKm(a, b);
  return Math.round((km * 1.35) / 100 + 4);
}
