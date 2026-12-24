import { GCP_REGIONS, estimateFiberRttMs } from './gcp-data.js';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const HIERARCHY_QUESTIONS = [
  {
    prompt: 'Which GCP layer represents an isolated failure domain with independent power, cooling, and networking inside a region?',
    answer: 'Zone (e.g., us-west1-a)',
    options: ['Region (e.g., us-west1)', 'Zone (e.g., us-west1-a)', 'VPC Subnet', 'Edge PoP']
  },
  {
    prompt: 'Why should production GKE nodes or VMs be spread across 3 zones inside one region?',
    answer: 'To survive a single-zone outage with low inter-zone latency',
    options: [
      'To survive a single-zone outage with low inter-zone latency',
      'To automatically double internet bandwidth limits',
      'To move data across continents automatically',
      'Zones only exist for Cloud DNS'
    ]
  },
  {
    prompt: 'In Google Cloud, is a VPC network a zonal, regional, or global resource?',
    answer: 'Global (while subnets are regional)',
    options: [
      'Zonal only',
      'Regional only',
      'Global (while subnets are regional)',
      'Per data center rack'
    ]
  },
  {
    prompt: 'Which region uses zone suffixes b, c, and d instead of a, b, and c?',
    answer: 'europe-west1 (Belgium) & us-east1 (South Carolina)',
    options: [
      'us-west2 (Los Angeles)',
      'europe-west1 (Belgium) & us-east1 (South Carolina)',
      'asia-northeast1 (Tokyo)',
      'australia-southeast1 (Sydney)'
    ]
  },
  {
    prompt: 'What sits closest to end users to cache Cloud CDN assets and terminate traffic onto Google’s private backbone?',
    answer: 'Edge Point of Presence (PoP)',
    options: [
      'Borg compute cluster',
      'Edge Point of Presence (PoP)',
      'Persistent Disk snapshot',
      'Single Compute Zone'
    ]
  }
];

export function buildQuizQuestions(mode = 'region', count = 5) {
  if (mode === 'hierarchy') {
    return shuffle(HIERARCHY_QUESTIONS).slice(0, count);
  }

  if (mode === 'latency') {
    const questions = [];
    for (let i = 0; i < count; i++) {
      const [origin, candA, candB] = shuffle(GCP_REGIONS);
      const rttA = estimateFiberRttMs(origin, candA);
      const rttB = estimateFiberRttMs(origin, candB);
      const winner = rttA <= rttB ? candA : candB;
      questions.push({
        prompt: `From ${origin.id} (${origin.city}), which destination has lower estimated fiber RTT?`,
        answer: `${winner.id} (${winner.city}) — ~${Math.min(rttA, rttB)} ms`,
        options: [
          `${candA.id} (${candA.city}) — ~${rttA} ms`,
          `${candB.id} (${candB.city}) — ~${rttB} ms`
        ].map((label, idx) => ({
          label: idx === 0 ? `${candA.id} (${candA.city})` : `${candB.id} (${candB.city})`,
          full: label,
          correct: (idx === 0 ? candA.id : candB.id) === winner.id
        })),
        explain: `Estimated RTT: ${candA.id} ≈ ${rttA} ms vs ${candB.id} ≈ ${rttB} ms`
      });
    }
    return questions;
  }

  // Default: 'region' mode
  const targets = shuffle(GCP_REGIONS).slice(0, count);
  return targets.map((target) => {
    const distractors = shuffle(GCP_REGIONS.filter((r) => r.id !== target.id)).slice(0, 3);
    const choices = shuffle([target, ...distractors]);
    return {
      prompt: `Where is Google Cloud region "${target.id}" located?`,
      answer: `${target.city}, ${target.country}`,
      options: choices.map((c) => `${c.city}, ${c.country}`),
      explain: `${target.id} has ${target.zones.length} standard zones (${target.zones.join(', ')}).`
    };
  });
}
