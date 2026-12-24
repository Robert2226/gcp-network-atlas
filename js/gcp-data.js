/**
 * Public Google Cloud Region, Zone & Infrastructure Metadata
 *
 * Strictly uses publicly documented Google Cloud region IDs, city/country
 * names, and standard zone suffixes (see: https://cloud.google.com/compute/docs/regions-zones).
 * Coordinates represent approximate city centers — NOT exact data center street addresses.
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
    note: 'Pacific Northwest flagship region on the Columbia River; strong low-carbon hydroelectric grid profile in public sustainability disclosures.'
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
    note: 'Low-latency metro region serving Southern California and major trans-Pacific subsea cable gateways.'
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
    note: 'Central US core region with 4 standard zones; popular default for balanced US-wide latency and broad service availability.'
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
    note: 'South-central US region serving Texas enterprise traffic and Gulf/Mexico connectivity.'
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
    note: 'Long-running East Coast region using zone suffixes b, c, and d; common dual-region partner for US workloads.'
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
    note: 'Northern Virginia hub near major East Coast internet exchange points and transatlantic fiber corridors.'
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
    note: 'Eastern Canada region supporting Canadian data residency on Québec’s hydro-rich electricity grid.'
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
    note: 'Primary South American cloud hub connecting regional traffic to North America via Atlantic subsea cable systems.'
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
    note: 'Core Western Europe hub (zones b, c, d) positioned at the crossroads of major European fiber routes.'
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
    note: 'UK region serving London financial/media low-latency workloads and transatlantic interconnectivity.'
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
    note: 'Central European metro region located near major continental internet exchange peering hubs.'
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
    note: 'Northern Netherlands coastal region publicly highlighted for wind energy sourcing and broad compute capacity.'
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
    note: 'Nordic region publicly known for Gulf of Finland seawater cooling and community heat-recovery sustainability design.'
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
    note: 'Eastern Mediterranean region bridging European, Middle Eastern, and South Asian fiber pathways.'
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
    note: 'First Google Cloud region on the African continent, lowering latency for regional enterprise and mobile apps.'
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
    note: 'Western India gateway region connected to major Indian Ocean subsea cable landing ecosystems.'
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
    note: 'Long-standing APAC core region serving East Asia with trans-Pacific fiber links to North America.'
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
    note: 'High-density peering hub connecting Greater China and Southeast Asian enterprise traffic.'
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
    note: 'Major Northeast Asia hub anchoring multiple high-capacity Pacific subsea cables toward Oregon and California.'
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
    note: 'Primary Oceania region linked across the Pacific to US West Coast and northwest to Singapore.'
  }
];

/**
 * Conceptual inter-region backbone routes (illustrative high-level topology
 * of global fiber connectivity — NOT exact physical cable landing paths).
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
    level: '1. Global Network & Edge PoPs',
    code: 'global',
    color: '#4285F4',
    summary: 'Google’s private software-defined global fiber backbone carries traffic between regions and over 100+ edge Points of Presence (PoPs) before entering the public internet.',
    example: 'Cloud Load Balancing (Global) · Cloud CDN · VPC (Global resource)'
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
    summary: 'A deployment area inside a region with independent power, cooling, and networking. Spreading VMs or GKE nodes across 3 zones protects against a single-zone outage.',
    example: 'us-west1-a, us-west1-b, us-west1-c (single-zone outage isolation)'
  },
  {
    level: '4. Cluster (Compute Fabric)',
    code: 'cluster-fabric',
    color: '#FBBC05',
    summary: 'Inside each zone, Google groups servers into distinct physical clusters managed by Borg (Google’s internal cluster manager) — powering GCE VMs and GKE nodes.',
    example: 'Conceptual hardware scheduling domain (exact internal topology is not public)'
  },
  {
    level: '5. Data Center Building & Racks',
    code: 'dc-hall',
    color: '#F59E0B',
    summary: 'High-efficiency facilities holding custom servers, Jupiter optical fabric switches, redundant UPS/power, and cooling systems (air, evaporative, or seawater in Hamina).',
    example: 'Public cities disclosed; exact street addresses are restricted for security'
  },
  {
    level: '6. Your Workload (VM / Pod / Service)',
    code: 'workload',
    color: '#EA4335',
    summary: 'Where your actual apps live: Compute Engine VMs, GKE pods, Cloud Run containers, or Cloud Firestore databases replicated across zones or regions.',
    example: 'Regional GKE cluster spanning 3 zones · Multi-region Cloud Storage'
  }
];

/**
 * Great-circle distance using the Haversine formula (km).
 */
export function haversineKm(a, b) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Conceptual round-trip fiber latency estimate (ms).
 * Light in glass fiber travels ~200 km/ms (so 100 km/ms round-trip),
 * plus a ~1.35x path-curvature/routing multiplier and 4 ms base overhead.
 */
export function estimateFiberRttMs(a, b) {
  if (a.id === b.id) return 1;
  const km = haversineKm(a, b);
  return Math.round((km * 1.35) / 100 + 4);
}
