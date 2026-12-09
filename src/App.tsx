import React, { useEffect, useMemo, useState } from 'react';

type FactorKey = 'c' | 's' | 'd' | 'w' | 'p' | 'f' | 'e';

type RegionName =
  | 'Southern Kern County'
  | 'Central San Joaquin Valley'
  | 'Northern Valley & Delta';

interface SiteRecord {
  rank: number;
  site: string;
  county: string;
  region: RegionName;
  capacity_mt: number;
  c: number;
  caprock_desc: string;
  s: number;
  depth_ft: number;
  d: number;
  well_density: number;
  w: number;
  source_dist_mi: number;
  p: number;
  fault_dist_mi: number;
  f: number;
  usdw_dist_mi: number;
  e: number;
  epa_status: string;
  classification: string;
  citation: string;
}

interface FactorConfig {
  key: FactorKey;
  label: string;
  shortLabel: string;
  weight: number;
  rubric: {
    poor: string;
    fair: string;
    good: string;
    excellent: string;
  };
  scientificBasis: string;
  relatedSources: string;
}

type WeightPresetId = 'original' | 'equal' | 'safety' | 'capacity' | 'custom';

interface WeightPreset {
  id: WeightPresetId;
  label: string;
  purpose: string;
  weights: Record<FactorKey, number>;
}

interface MapCoords {
  x: number;
  y: number;
  lx: number;
  ly: number;
  align?: 'start' | 'end';
}

interface SourceHub {
  id: string;
  label: string;
  region: RegionName;
  industries: string;
  x: number;
  y: number;
  lx: number;
  ly: number;
}

const SOURCE_HUBS: SourceHub[] = [
  {
    id: 'sac',
    label: 'Sacramento',
    region: 'Northern Valley & Delta',
    industries: 'Power generation, food processing, biomass & manufacturing',
    x: 174,
    y: 88,
    lx: 190,
    ly: 90,
  },
  {
    id: 'bay',
    label: 'Bay Area',
    region: 'Northern Valley & Delta',
    industries: 'Refineries and chemical processing',
    x: 112,
    y: 130,
    lx: 102,
    ly: 130,
  },
  {
    id: 'stockton',
    label: 'Stockton',
    region: 'Northern Valley & Delta',
    industries: 'Power generation, food processing, biomass & manufacturing',
    x: 182,
    y: 146,
    lx: 198,
    ly: 162,
  },
  {
    id: 'fresno',
    label: 'Fresno / Kings',
    region: 'Central San Joaquin Valley',
    industries:
      'Agricultural processing, food production, biomass & manufacturing',
    x: 234,
    y: 226,
    lx: 252,
    ly: 252,
  },
  {
    id: 'kern',
    label: 'Kern / Bakersfield',
    region: 'Southern Kern County',
    industries: 'Power generation, refineries & gas processing',
    x: 292,
    y: 382,
    lx: 322,
    ly: 442,
  },
  {
    id: 'mojave',
    label: 'Tehachapi / Mojave',
    region: 'Southern Kern County',
    industries: 'Cement manufacturing',
    x: 328,
    y: 454,
    lx: 242,
    ly: 456,
  },
  {
    id: 'la-basin',
    label: 'LA Basin (outside map)',
    region: 'Southern Kern County',
    industries: 'Refineries and hydrogen plants',
    x: 336,
    y: 470,
    lx: 348,
    ly: 470,
  },
];

function resolveHubForSite(
  site: Pick<SiteRecord, 'site' | 'county' | 'region'>
): SourceHub {
  if (site.region === 'Southern Kern County') {
    return SOURCE_HUBS.find((h) => h.id === 'kern')!;
  }
  if (site.region === 'Central San Joaquin Valley') {
    return SOURCE_HUBS.find((h) => h.id === 'fresno')!;
  }
  if (site.site.includes('Sutter') || site.site.includes('Pelican Yolo')) {
    return SOURCE_HUBS.find((h) => h.id === 'sac')!;
  }
  if (site.site.includes('Montezuma') || site.site.includes('Rio Vista')) {
    return SOURCE_HUBS.find((h) => h.id === 'bay')!;
  }
  return SOURCE_HUBS.find((h) => h.id === 'stockton')!;
}

const SITE_MAP_COORDS: Record<string, MapCoords> = {
  'Sutter Decarbonization Basin': {
    x: 168,
    y: 66,
    lx: 208,
    ly: 62,
    align: 'start',
  },
  'Pelican Yolo Storage Basin': {
    x: 152,
    y: 82,
    lx: 108,
    ly: 80,
    align: 'end',
  },
  'Montezuma NorCal Hub': {
    x: 134,
    y: 112,
    lx: 100,
    ly: 110,
    align: 'end',
  },
  'Rio Vista Gas Field': {
    x: 148,
    y: 118,
    lx: 208,
    ly: 114,
    align: 'start',
  },
  'Storage Lodi': {
    x: 172,
    y: 128,
    lx: 208,
    ly: 130,
    align: 'start',
  },
  'Storage McDonald Island': {
    x: 160,
    y: 138,
    lx: 208,
    ly: 146,
    align: 'start',
  },
  'Merced Deep Saline Unit': {
    x: 198,
    y: 182,
    lx: 248,
    ly: 180,
    align: 'start',
  },
  'Chowchilla Gas Field': {
    x: 214,
    y: 200,
    lx: 248,
    ly: 198,
    align: 'start',
  },
  'Gill Ranch (Saline Structure)': {
    x: 220,
    y: 218,
    lx: 154,
    ly: 216,
    align: 'end',
  },
  'Raisin City / Helm': {
    x: 228,
    y: 236,
    lx: 248,
    ly: 236,
    align: 'start',
  },
  Coalinga: {
    x: 212,
    y: 256,
    lx: 154,
    ly: 256,
    align: 'end',
  },
  'Guijarral Hills': {
    x: 228,
    y: 266,
    lx: 154,
    ly: 272,
    align: 'end',
  },
  'Kettleman North Dome': {
    x: 234,
    y: 278,
    lx: 256,
    ly: 268,
    align: 'start',
  },
  'Kettleman Middle Dome': {
    x: 240,
    y: 290,
    lx: 154,
    ly: 290,
    align: 'end',
  },
  'Trico Gas Field': {
    x: 258,
    y: 306,
    lx: 298,
    ly: 292,
    align: 'start',
  },
  'Deer Creek': {
    x: 278,
    y: 316,
    lx: 300,
    ly: 308,
    align: 'start',
  },
  'Terra Bella': {
    x: 276,
    y: 330,
    lx: 300,
    ly: 325,
    align: 'start',
  },
  'Lost Hills': {
    x: 248,
    y: 342,
    lx: 170,
    ly: 330,
    align: 'end',
  },
  'South Belridge': {
    x: 252,
    y: 354,
    lx: 170,
    ly: 346,
    align: 'end',
  },
  Cymric: {
    x: 246,
    y: 366,
    lx: 170,
    ly: 363,
    align: 'end',
  },
  'Elk Hills': {
    x: 262,
    y: 376,
    lx: 170,
    ly: 380,
    align: 'end',
  },
  'Midway-Sunset': {
    x: 242,
    y: 386,
    lx: 170,
    ly: 397,
    align: 'end',
  },
  'Buena Vista': {
    x: 256,
    y: 396,
    lx: 170,
    ly: 414,
    align: 'end',
  },
  'Rio Bravo / Greeley': {
    x: 278,
    y: 356,
    lx: 322,
    ly: 342,
    align: 'start',
  },
  'Kern Front': {
    x: 288,
    y: 364,
    lx: 322,
    ly: 359,
    align: 'start',
  },
  'Rosedale / Bellevue': {
    x: 274,
    y: 372,
    lx: 322,
    ly: 376,
    align: 'start',
  },
  'Kern River': {
    x: 296,
    y: 372,
    lx: 322,
    ly: 393,
    align: 'start',
  },
  Fruitvale: {
    x: 284,
    y: 382,
    lx: 322,
    ly: 410,
    align: 'start',
  },
  'Ten Section': {
    x: 270,
    y: 390,
    lx: 322,
    ly: 427,
    align: 'start',
  },
};

const SITES: SiteRecord[] = [
  {
    rank: 1,
    site: 'Elk Hills',
    county: 'Kern',
    region: 'Southern Kern County',
    capacity_mt: 350.0,
    c: 10.0,
    caprock_desc: '950ft Marine Shale (>1200ft Reef Ridge)',
    s: 9.5,
    depth_ft: 5500.0,
    d: 10.0,
    well_density: 42.0,
    w: 8.0,
    source_dist_mi: 2.5,
    p: 9.0,
    fault_dist_mi: 6.2,
    f: 8.5,
    usdw_dist_mi: 4.5,
    e: 9.0,
    epa_status: 'Permit Issued (CTV-1)',
    classification:
      'Tier 1 Benchmark: Deep porous Stevens/Carneros reservoirs & thick marine shale seal',
    citation:
      'CalGEM Vol. 1 (Central CA, 4th Ed., 1998), pp. 542–558; USGS Prof. Paper 1801; EPA Class VI Permit',
  },
  {
    rank: 2,
    site: 'Rio Vista Gas Field',
    county: 'San Joaquin / Solano',
    region: 'Northern Valley & Delta',
    capacity_mt: 250.0,
    c: 10.0,
    caprock_desc: '900ft Claystone & Eocene Shales',
    s: 9.0,
    depth_ft: 4500.0,
    d: 8.0,
    well_density: 38.0,
    w: 8.5,
    source_dist_mi: 4.0,
    p: 9.0,
    fault_dist_mi: 5.8,
    f: 8.5,
    usdw_dist_mi: 4.0,
    e: 9.0,
    epa_status: 'Application Filed / Technical Review',
    classification:
      'Top Tier: Northern CA largest gas trap & thick claystone seal',
    citation:
      'CalGEM Northern CA Vol. 3 / DOGGR District 6 Records, pp. 410–425; Regional Gas Trap Archives',
  },
  {
    rank: 3,
    site: 'Kettleman North Dome',
    county: 'Kings',
    region: 'Central San Joaquin Valley',
    capacity_mt: 280.0,
    c: 10.0,
    caprock_desc: '1000ft Kreyenhagen Shale',
    s: 9.0,
    depth_ft: 7200.0,
    d: 9.5,
    well_density: 45.0,
    w: 8.5,
    source_dist_mi: 8.0,
    p: 8.5,
    fault_dist_mi: 7.5,
    f: 9.0,
    usdw_dist_mi: 4.2,
    e: 9.0,
    epa_status: 'No EPA Application Identified (Commercial Opportunity)',
    classification:
      "Top Tier: True 'Elk Hills Twin' (Deep Saline/Depleted Anticline)",
    citation:
      'CalGEM Vol. 1 (Central CA, 4th Ed., 1998), pp. 290–305; USGS SIR 2012-5153',
  },
  {
    rank: 4,
    site: 'Rio Bravo / Greeley',
    county: 'Kern',
    region: 'Southern Kern County',
    capacity_mt: 140.0,
    c: 7.5,
    caprock_desc: '1500ft McClure & Monterey Baffles',
    s: 9.5,
    depth_ft: 11200.0,
    d: 7.5,
    well_density: 35.0,
    w: 8.5,
    source_dist_mi: 3.0,
    p: 9.5,
    fault_dist_mi: 8.0,
    f: 9.5,
    usdw_dist_mi: 5.0,
    e: 9.0,
    epa_status: 'Application Filed / Technical Review',
    classification: 'Top Tier: Ultra-deep saline/depleted Stevens sands',
    citation:
      'CalGEM Vol. 1 (Central CA, 4th Ed., 1998), pp. 412–425; District 4 Deep Well Records',
  },
  {
    rank: 5,
    site: 'Ten Section',
    county: 'Kern',
    region: 'Southern Kern County',
    capacity_mt: 160.0,
    c: 8.0,
    caprock_desc: '1100ft Reef Ridge & Monterey Shales',
    s: 9.5,
    depth_ft: 8200.0,
    d: 8.0,
    well_density: 55.0,
    w: 8.0,
    source_dist_mi: 3.5,
    p: 9.5,
    fault_dist_mi: 6.5,
    f: 9.0,
    usdw_dist_mi: 3.8,
    e: 8.5,
    epa_status: 'Application Filed / Technical Review',
    classification: 'Top Tier: Deep Stevens Sandstone anticlinal trap',
    citation:
      'CalGEM Vol. 1 (Central CA, 4th Ed., 1998), pp. 478–489; Shell Western E&P Archives',
  },
  {
    rank: 6,
    site: 'Storage McDonald Island',
    county: 'San Joaquin',
    region: 'Northern Valley & Delta',
    capacity_mt: 180.0,
    c: 8.5,
    caprock_desc: '900ft Meganos Claystone',
    s: 9.0,
    depth_ft: 5300.0,
    d: 10.0,
    well_density: 40.0,
    w: 8.5,
    source_dist_mi: 6.5,
    p: 8.5,
    fault_dist_mi: 5.2,
    f: 8.5,
    usdw_dist_mi: 3.5,
    e: 8.5,
    epa_status: 'Application Filed / Technical Review',
    classification:
      'Top Tier: Major regional gas storage reservoir (CTV VI Review)',
    citation:
      'DOGGR District 6 Technical Papers, pp. 112–128; PG&E Underground Storage Records',
  },
  {
    rank: 7,
    site: 'Montezuma NorCal Hub',
    county: 'Solano',
    region: 'Northern Valley & Delta',
    capacity_mt: 150.0,
    c: 8.0,
    caprock_desc: '900ft Regional Marine Claystone',
    s: 9.0,
    depth_ft: 5800.0,
    d: 10.0,
    well_density: 42.0,
    w: 8.5,
    source_dist_mi: 5.0,
    p: 9.0,
    fault_dist_mi: 5.0,
    f: 8.5,
    usdw_dist_mi: 3.2,
    e: 8.5,
    epa_status: 'Application Filed / Technical Review',
    classification:
      'Top Tier: Dedicated NorCal industrial hub (EPA Review: 40 Mt)',
    citation:
      'CalGEM Regional Subsurface Assessment Files; DOGGR Northern District Reports, pp. 205–218',
  },
  {
    rank: 8,
    site: 'Kettleman Middle Dome',
    county: 'Kings',
    region: 'Central San Joaquin Valley',
    capacity_mt: 120.0,
    c: 7.5,
    caprock_desc: '900ft Kreyenhagen Shale',
    s: 9.0,
    depth_ft: 9100.0,
    d: 8.0,
    well_density: 52.0,
    w: 8.0,
    source_dist_mi: 7.5,
    p: 8.5,
    fault_dist_mi: 7.0,
    f: 9.0,
    usdw_dist_mi: 3.5,
    e: 8.5,
    epa_status: 'No EPA Application Identified (Commercial Opportunity)',
    classification:
      'Top Tier: Deep anticlinal structure with high-pressure seals',
    citation:
      'CalGEM Vol. 1 (Central CA, 4th Ed., 1998), pp. 282–289; USGS Open-File Report',
  },
  {
    rank: 9,
    site: 'Gill Ranch (Saline Structure)',
    county: 'Fresno',
    region: 'Central San Joaquin Valley',
    capacity_mt: 130.0,
    c: 7.5,
    caprock_desc: '900ft Eocene Domengine Shale',
    s: 9.0,
    depth_ft: 5800.0,
    d: 10.0,
    well_density: 48.0,
    w: 8.5,
    source_dist_mi: 9.0,
    p: 8.5,
    fault_dist_mi: 5.5,
    f: 8.5,
    usdw_dist_mi: 3.5,
    e: 8.5,
    epa_status: 'Application Filed / Technical Review',
    classification: 'Top Tier: Proven thick gas caprock seal (EPA Review)',
    citation:
      'CalGEM District 6 Technical Files, pp. 310–324; Regional Saline Aquifer Assessment',
  },
  {
    rank: 10,
    site: 'Raisin City / Helm',
    county: 'Fresno',
    region: 'Central San Joaquin Valley',
    capacity_mt: 110.0,
    c: 7.0,
    caprock_desc: '850ft Kreyenhagen & Moreno Shales',
    s: 8.5,
    depth_ft: 6200.0,
    d: 10.0,
    well_density: 72.0,
    w: 7.5,
    source_dist_mi: 8.5,
    p: 8.5,
    fault_dist_mi: 4.2,
    f: 8.0,
    usdw_dist_mi: 3.0,
    e: 8.0,
    epa_status: 'Application Filed / Technical Review',
    classification: 'High Potential: Deep Eocene saline sand formations',
    citation:
      'CalGEM Vol. 1 (Central CA, 4th Ed., 1998), pp. 426–438; Fresno County Subsurface Records',
  },
  {
    rank: 11,
    site: 'Sutter Decarbonization Basin',
    county: 'Sutter',
    region: 'Northern Valley & Delta',
    capacity_mt: 110.0,
    c: 7.0,
    caprock_desc: '850ft Upper Forbes Shale',
    s: 8.5,
    depth_ft: 5500.0,
    d: 10.0,
    well_density: 65.0,
    w: 8.0,
    source_dist_mi: 7.0,
    p: 8.5,
    fault_dist_mi: 4.8,
    f: 8.5,
    usdw_dist_mi: 3.2,
    e: 8.5,
    epa_status: 'Application Filed / Technical Review',
    classification:
      'High Potential: Calpine Sutter Project (EPA Review: 22 Mt)',
    citation:
      'CalGEM Northern California Basin Files, pp. 150–165; DOGGR District 6 Technical Reports',
  },
  {
    rank: 12,
    site: 'Merced Deep Saline Unit',
    county: 'Merced',
    region: 'Central San Joaquin Valley',
    capacity_mt: 100.0,
    c: 7.0,
    caprock_desc: '850ft Eocene/Miocene Confining Clays',
    s: 8.5,
    depth_ft: 6000.0,
    d: 10.0,
    well_density: 68.0,
    w: 8.0,
    source_dist_mi: 12.0,
    p: 8.0,
    fault_dist_mi: 4.5,
    f: 8.5,
    usdw_dist_mi: 2.8,
    e: 8.0,
    epa_status: 'No EPA Application Identified (Commercial Opportunity)',
    classification: 'High Potential: Central Valley deep saline formation',
    citation:
      'CalGEM San Joaquin Basin Hydrogeological Archives, pp. 210–225; USGS Prof. Paper',
  },
  {
    rank: 13,
    site: 'Guijarral Hills',
    county: 'Kings',
    region: 'Central San Joaquin Valley',
    capacity_mt: 50.0,
    c: 6.0,
    caprock_desc: '850ft Regional Marine Claystone',
    s: 8.5,
    depth_ft: 8400.0,
    d: 8.0,
    well_density: 62.0,
    w: 8.0,
    source_dist_mi: 10.5,
    p: 8.5,
    fault_dist_mi: 4.0,
    f: 8.0,
    usdw_dist_mi: 2.9,
    e: 8.0,
    epa_status: 'No EPA Application Identified',
    classification: 'High Potential: Deep Eocene sand trap',
    citation:
      'CalGEM Vol. 1 (Central CA, 4th Ed., 1998), pp. 235–242; Kings County Field Records',
  },
  {
    rank: 14,
    site: 'Buena Vista',
    county: 'Kern',
    region: 'Southern Kern County',
    capacity_mt: 140.0,
    c: 7.5,
    caprock_desc: '800ft Etchegoin Claystones',
    s: 8.5,
    depth_ft: 4800.0,
    d: 7.5,
    well_density: 75.0,
    w: 7.5,
    source_dist_mi: 4.5,
    p: 9.0,
    fault_dist_mi: 4.0,
    f: 8.0,
    usdw_dist_mi: 3.5,
    e: 8.5,
    epa_status: 'Application Filed / Technical Review',
    classification: 'Strong Subsurface Match (Reef Ridge Caprock Seal)',
    citation:
      'CalGEM Vol. 1 (Central CA, 4th Ed., 1998), pp. 110–124; District 4 Anticlinal Trap Records',
  },
  {
    rank: 15,
    site: 'Pelican Yolo Storage Basin',
    county: 'Yolo',
    region: 'Northern Valley & Delta',
    capacity_mt: 90.0,
    c: 6.5,
    caprock_desc: '800ft Eocene Marine Shales',
    s: 8.0,
    depth_ft: 4800.0,
    d: 7.5,
    well_density: 70.0,
    w: 7.5,
    source_dist_mi: 8.0,
    p: 8.5,
    fault_dist_mi: 4.2,
    f: 8.0,
    usdw_dist_mi: 2.8,
    e: 8.0,
    epa_status: 'Application Filed / Technical Review',
    classification: 'High Potential: Pelican Renewables Woodland (EPA Review)',
    citation:
      'CalGEM Northern District Files, pp. 340–355; Yolo County Gas Storage Records',
  },
  {
    rank: 16,
    site: 'Rosedale / Bellevue',
    county: 'Kern',
    region: 'Southern Kern County',
    capacity_mt: 55.0,
    c: 6.0,
    caprock_desc: '750ft Fruitvale Shale / Monterey',
    s: 8.0,
    depth_ft: 6500.0,
    d: 10.0,
    well_density: 95.0,
    w: 6.5,
    source_dist_mi: 6.0,
    p: 8.5,
    fault_dist_mi: 1.8,
    f: 6.0,
    usdw_dist_mi: 1.8,
    e: 7.0,
    epa_status: 'No EPA Application Identified',
    classification: 'Moderate: Deep sands, urban encroachment risk',
    citation:
      'CalGEM Vol. 1 (Central CA, 4th Ed., 1998), pp. 450–462; District 4 Subsurface Records',
  },
  {
    rank: 17,
    site: 'Chowchilla Gas Field',
    county: 'Madera',
    region: 'Central San Joaquin Valley',
    capacity_mt: 50.0,
    c: 6.0,
    caprock_desc: '750ft Marine Shale',
    s: 7.5,
    depth_ft: 3500.0,
    d: 5.0,
    well_density: 82.0,
    w: 7.5,
    source_dist_mi: 9.5,
    p: 8.5,
    fault_dist_mi: 4.0,
    f: 8.0,
    usdw_dist_mi: 2.2,
    e: 7.5,
    epa_status: 'No EPA Application Identified',
    classification: 'Moderate-High: Cretaceous gas sand trap',
    citation:
      'CalGEM District 6 Reports, pp. 180–192; Madera County Gas Accumulation Records',
  },
  {
    rank: 18,
    site: 'Cymric',
    county: 'Kern',
    region: 'Southern Kern County',
    capacity_mt: 120.0,
    c: 7.5,
    caprock_desc: '750ft Fractured Shale',
    s: 7.5,
    depth_ft: 3800.0,
    d: 5.0,
    well_density: 115.0,
    w: 6.0,
    source_dist_mi: 8.0,
    p: 8.5,
    fault_dist_mi: 3.2,
    f: 7.0,
    usdw_dist_mi: 2.0,
    e: 7.0,
    epa_status: 'No EPA Application Identified',
    classification: 'Moderate: Complex fault-bounded anticlinal fold',
    citation:
      'CalGEM Vol. 1 (Central CA, 4th Ed., 1998), pp. 155–172; District 4 Complex Structural Records',
  },
  {
    rank: 19,
    site: 'Coalinga',
    county: 'Fresno',
    region: 'Central San Joaquin Valley',
    capacity_mt: 95.0,
    c: 6.5,
    caprock_desc: '700ft Marine Claystone',
    s: 7.0,
    depth_ft: 3200.0,
    d: 4.0,
    well_density: 125.0,
    w: 5.5,
    source_dist_mi: 15.0,
    p: 8.0,
    fault_dist_mi: 3.0,
    f: 7.0,
    usdw_dist_mi: 2.1,
    e: 7.0,
    epa_status: 'No EPA Application Identified',
    classification: 'Moderate: Western margin structural trap',
    citation:
      'CalGEM Vol. 1 (Central CA, 4th Ed., 1998), pp. 132–154; Fresno County Historical Production Records',
  },
  {
    rank: 20,
    site: 'Fruitvale',
    county: 'Kern',
    region: 'Southern Kern County',
    capacity_mt: 85.0,
    c: 6.5,
    caprock_desc: '750ft Siltstone/Shale',
    s: 7.5,
    depth_ft: 4200.0,
    d: 7.0,
    well_density: 138.0,
    w: 5.0,
    source_dist_mi: 2.0,
    p: 9.0,
    fault_dist_mi: 0.8,
    f: 4.5,
    usdw_dist_mi: 1.2,
    e: 6.5,
    epa_status: 'No EPA Application Identified',
    classification:
      'Challenged: Direct overlap with Bakersfield urban footprint',
    citation:
      'CalGEM Vol. 1 (Central CA, 4th Ed., 1998), pp. 195–205; Kern County Subsurface Archives',
  },
  {
    rank: 21,
    site: 'Trico Gas Field',
    county: 'Tulare / Kings',
    region: 'Central San Joaquin Valley',
    capacity_mt: 45.0,
    c: 4.5,
    caprock_desc: '750ft Gas Trap Caprock',
    s: 7.5,
    depth_ft: 3100.0,
    d: 4.0,
    well_density: 88.0,
    w: 7.0,
    source_dist_mi: 14.0,
    p: 8.0,
    fault_dist_mi: 3.5,
    f: 7.0,
    usdw_dist_mi: 2.4,
    e: 7.0,
    epa_status: 'Application Filed / Technical Review',
    classification: 'Moderate: Depleted gas sands (EPA Application Filed)',
    citation:
      'CalGEM Vol. 1 (Central CA, 4th Ed., 1998), pp. 510–520; Tulare / Kings Basin Records',
  },
  {
    rank: 22,
    site: 'Storage Lodi',
    county: 'San Joaquin',
    region: 'Northern Valley & Delta',
    capacity_mt: 60.0,
    c: 6.0,
    caprock_desc: '650ft Eocene Claystone',
    s: 6.5,
    depth_ft: 2400.0,
    d: 2.0,
    well_density: 80.0,
    w: 7.0,
    source_dist_mi: 12.0,
    p: 8.0,
    fault_dist_mi: 4.5,
    f: 8.0,
    usdw_dist_mi: 1.8,
    e: 6.5,
    epa_status: 'No EPA Application Identified',
    classification: 'Moderate: Active gas storage analogue',
    citation:
      'CalGEM District 6 Technical Files, pp. 275–290; Lodi Gas Storage Project Records',
  },
  {
    rank: 23,
    site: 'Kern Front',
    county: 'Kern',
    region: 'Southern Kern County',
    capacity_mt: 70.0,
    c: 6.5,
    caprock_desc: '650ft Main Sand Cap',
    s: 6.5,
    depth_ft: 2200.0,
    d: 2.0,
    well_density: 140.0,
    w: 5.0,
    source_dist_mi: 5.0,
    p: 8.5,
    fault_dist_mi: 1.2,
    f: 5.0,
    usdw_dist_mi: 1.0,
    e: 5.5,
    epa_status: 'No EPA Application Identified',
    classification: 'Moderate-Low: Shallow main sands; target Vedder',
    citation:
      'CalGEM Vol. 1 (Central CA, 4th Ed., 1998), pp. 220–230; District 4 Shallow Reservoir Studies',
  },
  {
    rank: 24,
    site: 'Lost Hills',
    county: 'Kern',
    region: 'Southern Kern County',
    capacity_mt: 65.0,
    c: 6.0,
    caprock_desc: '650ft Diatomite Cap',
    s: 6.5,
    depth_ft: 2400.0,
    d: 2.0,
    well_density: 118.0,
    w: 6.0,
    source_dist_mi: 6.0,
    p: 8.5,
    fault_dist_mi: 2.5,
    f: 6.5,
    usdw_dist_mi: 1.5,
    e: 6.5,
    epa_status: 'No EPA Application Identified',
    classification: 'Challenged: Diatomite fracture complexity & well density',
    citation:
      'CalGEM Vol. 1 (Central CA, 4th Ed., 1998), pp. 306–318; Chevron Technical Archives & District 4',
  },
  {
    rank: 25,
    site: 'South Belridge',
    county: 'Kern',
    region: 'Southern Kern County',
    capacity_mt: 105.0,
    c: 7.0,
    caprock_desc: '550ft Thin Shale',
    s: 5.5,
    depth_ft: 2200.0,
    d: 2.0,
    well_density: 165.0,
    w: 4.5,
    source_dist_mi: 5.5,
    p: 8.5,
    fault_dist_mi: 2.1,
    f: 6.0,
    usdw_dist_mi: 1.2,
    e: 6.0,
    epa_status: 'No EPA Application Identified',
    classification: 'Challenged: High well density & thermal EOR stress',
    citation:
      'CalGEM Vol. 1 (Central CA, 4th Ed., 1998), pp. 88–104; District 4 Thermal Recovery Records',
  },
  {
    rank: 26,
    site: 'Midway-Sunset',
    county: 'Kern',
    region: 'Southern Kern County',
    capacity_mt: 220.0,
    c: 10.0,
    caprock_desc: '500ft Fractured Seal',
    s: 5.0,
    depth_ft: 1800.0,
    d: 1.0,
    well_density: 210.0,
    w: 3.0,
    source_dist_mi: 4.5,
    p: 8.5,
    fault_dist_mi: 0.4,
    f: 4.0,
    usdw_dist_mi: 0.8,
    e: 5.0,
    epa_status: 'No EPA Application Identified',
    classification:
      'Unsuitable: Extreme legacy well density & San Andreas Fault',
    citation:
      'CalGEM Vol. 1 (Central CA, 4th Ed., 1998), pp. 330–355; District 4 Comprehensive Reservoir Studies',
  },
  {
    rank: 27,
    site: 'Kern River',
    county: 'Kern',
    region: 'Southern Kern County',
    capacity_mt: 45.0,
    c: 4.5,
    caprock_desc: '250ft Thin/Lacking Caprock',
    s: 2.5,
    depth_ft: 900.0,
    d: 0.0,
    well_density: 240.0,
    w: 2.0,
    source_dist_mi: 3.5,
    p: 8.5,
    fault_dist_mi: 5.5,
    f: 8.5,
    usdw_dist_mi: 0.2,
    e: 4.0,
    epa_status: 'No EPA Application Identified',
    classification: 'Unsuitable: Shallow depth, USDW overlap, steam flood',
    citation:
      'CalGEM Vol. 1 (Central CA, 4th Ed., 1998), pp. 250–268; District 4 EOR & Aquifer Characterization',
  },
  {
    rank: 28,
    site: 'Deer Creek',
    county: 'Tulare',
    region: 'Central San Joaquin Valley',
    capacity_mt: 15.0,
    c: 3.0,
    caprock_desc: '300ft Thin Clay',
    s: 3.0,
    depth_ft: 1200.0,
    d: 1.0,
    well_density: 185.0,
    w: 4.0,
    source_dist_mi: 22.0,
    p: 7.0,
    fault_dist_mi: 1.1,
    f: 3.0,
    usdw_dist_mi: 0.3,
    e: 3.0,
    epa_status: 'No EPA Application Identified',
    classification: 'Unviable: Ultra-shallow, high USDW risk',
    citation:
      'CalGEM Vol. 1 (Central CA, 4th Ed., 1998), pp. 180–188; Tulare County Foothill Records',
  },
  {
    rank: 29,
    site: 'Terra Bella',
    county: 'Tulare',
    region: 'Central San Joaquin Valley',
    capacity_mt: 8.0,
    c: 1.0,
    caprock_desc: '200ft Thin Cap',
    s: 2.0,
    depth_ft: 900.0,
    d: 0.0,
    well_density: 190.0,
    w: 3.0,
    source_dist_mi: 25.0,
    p: 7.0,
    fault_dist_mi: 0.9,
    f: 2.5,
    usdw_dist_mi: 0.1,
    e: 2.5,
    epa_status: 'No EPA Application Identified',
    classification:
      'Unviable: Subcritical depth, unable to maintain supercritical CO2',
    citation:
      'CalGEM Vol. 1 (Central CA, 4th Ed., 1998), pp. 490–498; Tulare County Subsurface Records',
  },
];

const FACTORS: FactorConfig[] = [
  {
    key: 'c',
    label: 'Storage Capacity',
    shortLabel: 'Capacity',
    weight: 0.25,
    rubric: {
      poor: '< 10 Mt CO₂',
      fair: '10–50 Mt CO₂',
      good: '50–200 Mt CO₂',
      excellent: '> 200 Mt CO₂',
    },
    scientificBasis:
      'Estimates total metric tons of supercritical CO₂ a formation can retain based on pore volume, rock thickness, and trapping geometry.',
    relatedSources:
      'USGS National Assessment of Geologic Carbon Dioxide Storage Resources; CalGEM Vol. 1',
  },
  {
    key: 's',
    label: 'Caprock Quality',
    shortLabel: 'Caprock',
    weight: 0.2,
    rubric: {
      poor: 'Thin / fractured seal',
      fair: 'Moderate thickness',
      good: 'Thick seal, continuous',
      excellent: 'Very thick regional shale',
    },
    scientificBasis:
      'An impermeable shale or claystone sealing layer above the reservoir prevents buoyant CO₂ from migrating upward.',
    relatedSources:
      'U.S. Department of Energy (NETL) Carbon Storage FAQs; CalGEM Cross Sections',
  },
  {
    key: 'd',
    label: 'Reservoir Depth',
    shortLabel: 'Depth',
    weight: 0.15,
    rubric: {
      poor: '< 3,000 ft or > 12,000 ft',
      fair: '3k–4k ft or 10k–12k ft',
      good: '4k–5k ft or 8k–10k ft',
      excellent: '5k–8k ft (Optimal CO₂ phase)',
    },
    scientificBasis:
      'Below ~2,600–3,000 ft, subsurface pressure and temperature keep CO₂ in a dense supercritical phase, maximizing storage efficiency.',
    relatedSources:
      'U.S. Department of Energy (NETL) Carbon Storage FAQs; CalGEM Data Sheets',
  },
  {
    key: 'w',
    label: 'Well Integrity Risk',
    shortLabel: 'Well Integrity',
    weight: 0.15,
    rubric: {
      poor: '> 150 wells/mi², old',
      fair: '100–150 wells/mi²',
      good: '50–100 wells/mi²',
      excellent: '< 50 wells/mi², modern standards',
    },
    scientificBasis:
      'Legacy oil and gas boreholes can act as vertical leakage pathways if cement plugs are degraded or improperly abandoned.',
    relatedSources:
      'U.S. EPA Class VI Wells Guidance; CalGEM WellSTAR & District Records',
  },
  {
    key: 'p',
    label: 'Source Proximity',
    shortLabel: 'Proximity',
    weight: 0.1,
    rubric: {
      poor: '> 50 miles away',
      fair: '30–50 miles distance',
      good: '10–30 miles connector',
      excellent: '< 10 miles (Direct pipeline)',
    },
    scientificBasis:
      'Shorter pipeline distances between industrial emitters (refineries, power plants, cement) and storage sinks cut capital and operating costs.',
    relatedSources:
      'California Geological Survey (CGS); CARB Emissions & Infrastructure Maps',
  },
  {
    key: 'f',
    label: 'Seismic / Fault Risk',
    shortLabel: 'Seismic / Fault',
    weight: 0.1,
    rubric: {
      poor: 'On active fault trace',
      fair: 'Fault within 2 miles',
      good: 'Faults 2–5 miles',
      excellent: 'No active faults in 5+ mi',
    },
    scientificBasis:
      'Injecting CO₂ near active faults increases induced seismicity risk and can compromise caprock containment integrity.',
    relatedSources:
      'U.S. EPA Class VI Wells Guidance; CGS Fault Activity & Earthquake Maps',
  },
  {
    key: 'e',
    label: 'Environmental / USDW',
    shortLabel: 'USDW / Env.',
    weight: 0.05,
    rubric: {
      poor: 'Near residential / USDW',
      fair: 'Within 1 mi of schools',
      good: '1–3 mile buffer, USDW safe',
      excellent: '> 3 mi from pop., deep saline',
    },
    scientificBasis:
      'Protects Underground Sources of Drinking Water (USDW) and nearby communities through vertical separation and lateral buffers.',
    relatedSources:
      'U.S. EPA Class VI Wells Guidance; California Groundwater & Community Maps',
  },
];

const BASELINE_WEIGHTS: Record<FactorKey, number> = {
  c: 0.25,
  s: 0.2,
  d: 0.15,
  w: 0.15,
  p: 0.1,
  f: 0.1,
  e: 0.05,
};

const WEIGHT_PRESETS: WeightPreset[] = [
  {
    id: 'original',
    label: 'Original CarbonRank',
    purpose:
      'Baseline multi-criteria decision analysis (25 / 20 / 15 / 15 / 10 / 10 / 5%)',
    weights: { ...BASELINE_WEIGHTS },
  },
  {
    id: 'equal',
    label: 'Equal Weighting (~14.3% each)',
    purpose:
      'Tests whether the original weight distribution drives the #1 winner',
    weights: {
      c: Number((1 / 7).toFixed(4)),
      s: Number((1 / 7).toFixed(4)),
      d: Number((1 / 7).toFixed(4)),
      w: Number((1 / 7).toFixed(4)),
      p: Number((1 / 7).toFixed(4)),
      f: Number((1 / 7).toFixed(4)),
      e: Number((1 / 7).toFixed(4)),
    },
  },
  {
    id: 'safety',
    label: 'Safety-Focused Weighting',
    purpose:
      'Prioritizes caprock containment (25%), well integrity (25%), faults (15%) & USDW (10%)',
    weights: { c: 0.1, s: 0.25, d: 0.1, w: 0.25, p: 0.05, f: 0.15, e: 0.1 },
  },
  {
    id: 'capacity',
    label: 'Capacity-Focused Weighting',
    purpose:
      'Prioritizes total CO₂ storage volume (40%) for large-scale industrial hubs',
    weights: { c: 0.4, s: 0.15, d: 0.15, w: 0.1, p: 0.1, f: 0.05, e: 0.05 },
  },
];

const SAMPLE_QUESTIONS = [
  'Why is Elk Hills ranked higher than Kern River?',
  'Compare the three safest potential storage locations.',
  'How does legacy well density affect CO2 storage safety?',
  'What happens to site rankings when environmental protection receives more weight?',
  'What additional geological studies are required before selecting a site?',
  'What are the limitations of CarbonRank’s assessment?',
];

const APP_STYLES = `
  :root {
    --primary: #102a43;
    --primary-mid: #243b53;
    --accent: #0f766e;
    --accent-soft: #ccfbf1;
    --gold: #b45309;
    --gold-soft: #fef3c7;
    --danger: #b91c1c;
    --danger-soft: #fee2e2;
    --bg: #f8fafc;
    --surface: #ffffff;
    --surface-alt: #f1f5f9;
    --text: #0f172a;
    --muted: #475569;
    --border: #cbd5e1;
    --border-light: #e2e8f0;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: var(--bg);
    color: var(--text);
    line-height: 1.5;
    -webkit-font-smoothing: antialiased;
  }
  .hero {
    background: linear-gradient(135deg, #0b1f33 0%, #102a43 55%, #134e4a 100%);
    color: #ffffff;
    padding: 32px 24px 28px;
    border-bottom: 3px solid #14b8a6;
  }
  .wrap { max-width: 1260px; margin: 0 auto; }
  .hero-kicker {
    display: inline-block;
    font-size: 0.76rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #5eead4;
    margin-bottom: 8px;
  }
  .hero h1 {
    margin: 0 0 10px;
    font-size: 2.15rem;
    font-weight: 800;
    letter-spacing: -0.025em;
    line-height: 1.18;
    color: #ffffff;
    text-shadow: 0 2px 12px rgba(0, 0, 0, 0.35);
  }
  .hero h1 span.title-highlight {
    color: #5eead4;
  }
  .hero p {
    margin: 0;
    color: #cbd5e1;
    font-size: 0.98rem;
    max-width: 860px;
  }
  .badge-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 16px;
  }
  .badge {
    background: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.22);
    color: #f8fafc;
    padding: 5px 12px;
    border-radius: 999px;
    font-size: 0.8rem;
    font-weight: 600;
  }
  main { padding: 24px 24px 56px; }
  .nav-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-bottom: 22px;
    background: var(--surface);
    padding: 8px;
    border-radius: 12px;
    border: 1px solid var(--border);
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
  }
  .nav-btn {
    flex: 1 1 240px;
    padding: 11px 16px;
    border-radius: 9px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--muted);
    font-weight: 700;
    font-size: 0.9rem;
    cursor: pointer;
    transition: all 0.15s ease;
    text-align: center;
  }
  .nav-btn:hover {
    background: var(--surface-alt);
    color: var(--primary);
  }
  .nav-btn.active {
    background: var(--primary);
    color: #ffffff;
    box-shadow: 0 2px 6px rgba(16, 42, 67, 0.22);
  }
  .grid-2 {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
    gap: 18px;
    margin-bottom: 20px;
  }
  .map-layout {
    display: grid;
    grid-template-columns: minmax(380px, 540px) 1fr;
    gap: 18px;
    align-items: start;
  }
  @media (max-width: 960px) {
    .map-layout {
      grid-template-columns: 1fr;
    }
  }
  .map-panel {
    background: #f1f5f9;
    border: 1px solid #cbd5e1;
    border-radius: 12px;
    padding: 12px;
  }
  .map-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    font-size: 0.85rem;
    color: var(--muted);
    margin-top: 10px;
  }
  .legend-item {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-weight: 600;
  }
  .dot {
    width: 11px;
    height: 11px;
    border-radius: 999px;
    display: inline-block;
  }
  .site-detail-card {
    background: #f8fafc;
    border: 1px solid var(--border-light);
    border-radius: 12px;
    padding: 16px;
  }
  .card {
    background: var(--surface);
    border: 1px solid var(--border-light);
    border-radius: 14px;
    padding: 20px;
    box-shadow: 0 4px 14px rgba(15, 23, 42, 0.035);
    margin-bottom: 20px;
  }
  h2 {
    margin: 0 0 6px;
    font-size: 1.22rem;
    font-weight: 800;
    color: var(--primary);
    letter-spacing: -0.01em;
  }
  h3 {
    margin: 0 0 8px;
    font-size: 1.02rem;
    font-weight: 700;
    color: var(--primary-mid);
  }
  .sub {
    color: var(--muted);
    font-size: 0.89rem;
    margin: 0 0 14px;
  }
  .slider-row { margin-bottom: 12px; }
  .slider-top {
    display: flex;
    justify-content: space-between;
    font-size: 0.88rem;
    font-weight: 600;
    color: var(--text);
    margin-bottom: 3px;
  }
  input[type="range"] {
    width: 100%;
    accent-color: var(--accent);
    cursor: pointer;
  }
  select, input[type="text"] {
    padding: 8px 12px;
    border-radius: 8px;
    border: 1px solid var(--border);
    font-size: 0.9rem;
    color: var(--text);
    background: #ffffff;
  }
  button.chip {
    padding: 8px 13px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--surface-alt);
    color: var(--primary);
    font-weight: 600;
    font-size: 0.84rem;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  button.chip:hover:not(:disabled) {
    border-color: var(--accent);
    background: #f0fdfa;
  }
  button.chip:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  button.chip.active {
    background: var(--accent);
    color: #ffffff;
    border-color: var(--accent);
  }
  button.primary-btn {
    padding: 9px 16px;
    border-radius: 8px;
    border: none;
    background: var(--primary);
    color: #ffffff;
    font-weight: 700;
    font-size: 0.88rem;
    cursor: pointer;
    transition: background 0.15s ease;
  }
  button.primary-btn:hover:not(:disabled) {
    background: var(--accent);
  }
  button.primary-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  .ai-answer-box {
    margin-top: 14px;
    padding: 14px 16px;
    border-radius: 10px;
    background: #f8fafc;
    border: 1px solid var(--border);
    font-size: 0.9rem;
    white-space: pre-wrap;
  }
  .ai-error-box {
    margin-top: 12px;
    padding: 10px 14px;
    border-radius: 8px;
    background: var(--danger-soft);
    color: #991b1b;
    font-size: 0.85rem;
    font-weight: 600;
  }
  .score-box {
    background: linear-gradient(135deg, #f0fdfa 0%, #f8fafc 100%);
    border: 1px solid #99f6e4;
    border-radius: 12px;
    padding: 16px;
    margin-bottom: 14px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
  }
  .big-score {
    font-size: 2.15rem;
    font-weight: 800;
    color: var(--primary);
    line-height: 1.1;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.85rem;
  }
  th, td {
    padding: 9px 10px;
    border-bottom: 1px solid var(--border-light);
    text-align: left;
  }
  th {
    background: var(--surface-alt);
    color: var(--primary);
    font-weight: 700;
    position: sticky;
    top: 0;
    z-index: 1;
  }
  .table-scroll {
    max-height: 450px;
    overflow: auto;
    border: 1px solid var(--border-light);
    border-radius: 10px;
  }
  .pill {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 999px;
    font-size: 0.76rem;
    font-weight: 700;
    white-space: nowrap;
  }
  .t1 { background: #dcfce7; color: #166534; }
  .t2 { background: var(--gold-soft); color: #92400e; }
  .t3 { background: var(--danger-soft); color: #991b1b; }
  .flag {
    background: #fff1f2;
    color: #be123c;
    border: 1px solid #fecdd3;
    padding: 2px 7px;
    border-radius: 6px;
    font-size: 0.75rem;
    margin-right: 4px;
    display: inline-block;
    margin-bottom: 2px;
  }
  .warn-note {
    background: #fffbeb;
    color: #92400e;
    border: 1px solid #fde68a;
    padding: 6px 10px;
    border-radius: 8px;
    font-size: 0.8rem;
    font-weight: 600;
    margin-bottom: 10px;
  }
  .factor-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 16px;
  }
  .exp-selector {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: 12px;
    margin-bottom: 20px;
  }
  .exp-card-btn {
    text-align: left;
    padding: 15px 16px;
    border-radius: 12px;
    border: 2px solid var(--border-light);
    background: var(--surface);
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .exp-card-btn:hover {
    border-color: #5eead4;
  }
  .exp-card-btn.active {
    border-color: var(--accent);
    background: #f0fdfa;
  }
  .exp-tag {
    display: inline-block;
    font-size: 0.72rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--accent);
    margin-bottom: 4px;
  }
  .kpi-strip {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 12px;
    margin-bottom: 16px;
  }
  .kpi {
    background: var(--surface-alt);
    border: 1px solid var(--border-light);
    border-radius: 10px;
    padding: 12px 14px;
  }
  .kpi-label {
    font-size: 0.76rem;
    font-weight: 600;
    color: var(--muted);
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }
  .kpi-val {
    font-size: 1.25rem;
    font-weight: 800;
    color: var(--primary);
    margin-top: 2px;
  }
  .delta-up { color: #15803d; font-weight: 700; }
  .delta-down { color: #b91c1c; font-weight: 700; }
  .delta-flat { color: var(--muted); font-weight: 600; }
`;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function getEpaStatusSummary(status: string): string {
  const lower = status.toLowerCase();
  if (lower.includes('permit issued')) {
    return 'EPA Class VI: Permit Issued';
  }
  if (lower.includes('application filed')) {
    return 'EPA Class VI: Under Review';
  }
  return 'EPA Class VI: No Filing Found';
}

function getTierColor(tierName: string): string {
  if (tierName.startsWith('Tier 1')) return '#0f766e';
  if (tierName.startsWith('Tier 2')) return '#d97706';
  return '#dc2626';
}

function getMarkerRadius(capacityMt: number): number {
  return Number(clamp(4.2 + Math.sqrt(capacityMt) * 0.22, 4.5, 9.5).toFixed(1));
}

function formatShortCallout(rank: number, site: string): string {
  const clean = site
    .replace(' Decarbonization Basin', '')
    .replace(' Storage Basin', '')
    .replace(' Gas Field', '')
    .replace(' (Saline Structure)', '')
    .replace(' Deep Saline Unit', '')
    .replace('Rosedale / Bellevue', 'Rosedale/Bellevue')
    .replace('Rio Bravo / Greeley', 'Rio Bravo/Greeley')
    .replace('Raisin City / Helm', 'Raisin City/Helm');
  return `#${rank} ${clean}`;
}

function scoreCapacityFromMt(mt: number): number {
  if (mt > 200) return 10.0;
  if (mt >= 160) return 8.5;
  if (mt >= 130) return 8.0;
  if (mt >= 100) return 7.5;
  if (mt >= 70) return 6.5;
  if (mt >= 50) return 6.0;
  if (mt >= 30) return 4.5;
  if (mt >= 10) return 3.0;
  return 1.0;
}

function scoreProximityFromCost(
  distanceMi: number,
  ratePerTonMile: number
): number {
  const costPerTon = distanceMi * ratePerTonMile;
  if (ratePerTonMile === 0) return 10.0;
  const penalty = costPerTon / 45.0;
  return Number(clamp(10.0 - penalty, 1.0, 10.0).toFixed(2));
}

function computeWeighted(
  vals: Pick<SiteRecord, FactorKey>,
  activeWeights: Record<FactorKey, number>
) {
  let sum = 0;
  const rows = FACTORS.map((f) => {
    const sc = clamp(Number(vals[f.key] || 0), 0, 10);
    const w = Number(activeWeights[f.key] || 0);
    const pts = sc * w;
    sum += pts;
    return { ...f, weight: w, score: sc, pts };
  });
  return { total: Number(clamp(sum, 0, 10).toFixed(2)), rows };
}

function classifySite(score: number, w: number, f: number, e: number) {
  if (score >= 8.0 && w >= 7.5 && f >= 7.5 && e >= 7.5) {
    return { name: 'Tier 1: High Potential', cls: 't1' };
  }
  if (score >= 6.2 && w >= 5.0) {
    return { name: 'Tier 2: Needs Detailed Study', cls: 't2' };
  }
  return { name: 'Tier 3: High Risk / Unsuitable', cls: 't3' };
}

function getRiskFlags(item: SiteRecord): string[] {
  const flags: string[] = [];
  if (item.well_density >= 150 || item.w <= 4.0)
    flags.push(`Wells: ${item.well_density}/mi²`);
  if (item.depth_ft < 3000 || item.d <= 3.0)
    flags.push(`Shallow: ${item.depth_ft} ft`);
  if (item.fault_dist_mi < 2.0 || item.f <= 5.0)
    flags.push(`Fault: ${item.fault_dist_mi} mi`);
  if (item.usdw_dist_mi < 1.5 || item.e <= 5.0)
    flags.push(`USDW: ${item.usdw_dist_mi} mi`);
  return flags;
}

export default function App() {
  const [activeMainTab, setActiveMainTab] = useState<
    'criteria' | 'explorer' | 'experiments'
  >('explorer');
  const [selectedFactorTab, setSelectedFactorTab] = useState<FactorKey>('c');
  const [activeExperimentTab, setActiveExperimentTab] = useState<
    'exp1' | 'exp2' | 'exp3'
  >('exp1');

  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [currentValues, setCurrentValues] = useState<SiteRecord>({
    ...SITES[0],
  });

  const [weightPreset, setWeightPreset] = useState<WeightPresetId>('original');
  const [customWeights, setCustomWeights] = useState<Record<FactorKey, number>>({
    ...BASELINE_WEIGHTS,
  });

  const [exp1CapacityPct, setExp1CapacityPct] = useState<number>(100);
  const [exp1Top10Only, setExp1Top10Only] = useState<boolean>(true);

  const [exp2RatePerTonMile, setExp2RatePerTonMile] = useState<number>(5);
  const [exp2DemoDistance, setExp2DemoDistance] = useState<number>(50);
  const [exp2Top10Only, setExp2Top10Only] = useState<boolean>(true);

  const [exp3Top10Only, setExp3Top10Only] = useState<boolean>(true);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [tierFilter, setTierFilter] = useState<string>('ALL');
  const [regionFilter, setRegionFilter] = useState<string>('ALL');
  const [epaFilter, setEpaFilter] = useState<string>('ALL');

  const [showSourceHubs, setShowSourceHubs] = useState<boolean>(true);
  const [mapSelectedSiteName, setMapSelectedSiteName] =
    useState<string>('Elk Hills');
  const [activeHubId, setActiveHubId] = useState<string | null>(null);

  const [aiQuestion, setAiQuestion] = useState<string>('');
  const [aiAnswer, setAiAnswer] = useState<string>('');
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string>('');

  useEffect(() => {
    document.title =
      'CarbonRank Explorer — Geological CO₂ Storage Suitability';

    let metaDesc = document.querySelector<HTMLMetaElement>(
      'meta[name="description"]'
    );
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.name = 'description';
      document.head.appendChild(metaDesc);
    }
    metaDesc.content =
      'Explore 29 Central Valley geologic CO2 storage sites, AI suitability tiers, risk flags, and interactive sensitivity experiments.';

    const styleEl = document.createElement('style');
    styleEl.setAttribute('data-carbonrank-app', 'true');
    styleEl.textContent = APP_STYLES;
    document.head.appendChild(styleEl);
    return () => {
      styleEl.remove();
    };
  }, []);

  const activeWeights = useMemo(() => {
    if (weightPreset === 'custom') return customWeights;
    const found = WEIGHT_PRESETS.find((p) => p.id === weightPreset);
    return found ? found.weights : BASELINE_WEIGHTS;
  }, [weightPreset, customWeights]);

  const weightSumPct = useMemo(() => {
    const sum = Object.values(activeWeights).reduce((acc, v) => acc + v, 0);
    return Math.round(sum * 100);
  }, [activeWeights]);

  const baselineRanked = useMemo(() => {
    return SITES.map((s) => {
      const score = computeWeighted(s, BASELINE_WEIGHTS).total;
      return { ...s, baseScore: score };
    })
      .sort((a, b) => b.baseScore - a.baseScore)
      .map((s, idx) => ({ ...s, baseRank: idx + 1 }));
  }, []);

  const handleSelectSite = (index: number) => {
    const safeIdx = clamp(index, 0, SITES.length - 1);
    const picked = SITES[safeIdx];
    setSelectedIndex(safeIdx);
    setCurrentValues({ ...picked });
    setMapSelectedSiteName(picked.site);
  };

  const handleMapSiteClick = (siteName: string) => {
    setMapSelectedSiteName(siteName);
  };

  const handleHubClick = (hubId: string) => {
    setActiveHubId((prev) => (prev === hubId ? null : hubId));
  };

  const handleFactorChange = (key: FactorKey, nextVal: number) => {
    setCurrentValues((prev) => ({
      ...prev,
      [key]: nextVal,
    }));
  };

  const handleCustomWeightChange = (key: FactorKey, pctValue: number) => {
    setWeightPreset('custom');
    setCustomWeights((prev) => ({
      ...prev,
      [key]: Number((pctValue / 100).toFixed(4)),
    }));
  };

  const handleNormalizeCustomWeights = () => {
    const pctValues = FACTORS.map((f) =>
      Math.max(0, Math.round((customWeights[f.key] || 0) * 100))
    );
    const totalPct = pctValues.reduce((acc, v) => acc + v, 0);
    if (totalPct <= 0) {
      setCustomWeights({ ...BASELINE_WEIGHTS });
      setWeightPreset('custom');
      return;
    }
    const scaled = pctValues.map((v) => Math.round((v * 100) / totalPct));
    const currentTotal = scaled.reduce((acc, v) => acc + v, 0);
    const diff = 100 - currentTotal;
    if (diff !== 0) {
      let targetIdx = 0;
      for (let i = 1; i < scaled.length; i += 1) {
        if (scaled[i] > scaled[targetIdx]) targetIdx = i;
      }
      scaled[targetIdx] = Math.max(0, scaled[targetIdx] + diff);
    }
    const normalized = {} as Record<FactorKey, number>;
    FACTORS.forEach((f, idx) => {
      normalized[f.key] = Number((scaled[idx] / 100).toFixed(2));
    });
    setWeightPreset('custom');
    setCustomWeights(normalized);
  };

  const handleResetBaselineWeights = () => {
    setCustomWeights({ ...BASELINE_WEIGHTS });
    setWeightPreset('original');
  };

  const calcResult = useMemo(
    () => computeWeighted(currentValues, activeWeights),
    [currentValues, activeWeights]
  );

  const calcTier = useMemo(
    () =>
      classifySite(
        calcResult.total,
        currentValues.w,
        currentValues.f,
        currentValues.e
      ),
    [calcResult.total, currentValues.w, currentValues.f, currentValues.e]
  );

  const calcFlags = useMemo(() => getRiskFlags(currentValues), [currentValues]);

  const enrichedSites = useMemo(() => {
    return baselineRanked
      .map((s) => {
        const simScore = computeWeighted(s, activeWeights).total;
        const tier = classifySite(simScore, s.w, s.f, s.e);
        const flags = getRiskFlags(s);
        const epaSummary = getEpaStatusSummary(s.epa_status);
        const hub = resolveHubForSite(s);
        const coords = SITE_MAP_COORDS[s.site] || {
          x: 240,
          y: 260,
          lx: 295,
          ly: 260,
          align: 'start' as const,
        };
        return { ...s, simScore, tier, flags, epaSummary, hub, coords };
      })
      .sort((a, b) => b.simScore - a.simScore)
      .map((s, idx) => ({ ...s, currentRank: idx + 1 }));
  }, [baselineRanked, activeWeights]);

  const filteredSites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedSites.filter((item) => {
      const matchesTier =
        tierFilter === 'ALL' || item.tier.name.startsWith(tierFilter);
      const matchesRegion =
        regionFilter === 'ALL' || item.region === regionFilter;
      const matchesEpa =
        epaFilter === 'ALL' || item.epaSummary === epaFilter;
      const hay = `${item.site} ${item.county} ${item.region} ${item.epa_status} ${item.epaSummary}`.toLowerCase();
      const matchesQ = !q || hay.includes(q);
      return matchesTier && matchesRegion && matchesEpa && matchesQ;
    });
  }, [enrichedSites, searchQuery, tierFilter, regionFilter, epaFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    tierFilter !== 'ALL' ||
    regionFilter !== 'ALL' ||
    epaFilter !== 'ALL';

  const activeMapSite = useMemo(() => {
    return (
      filteredSites.find((s) => s.site === mapSelectedSiteName) ||
      filteredSites[0] ||
      enrichedSites[0]
    );
  }, [filteredSites, mapSelectedSiteName, enrichedSites]);

  const activeHub = useMemo(() => {
    if (!showSourceHubs || !activeHubId) return null;
    return SOURCE_HUBS.find((h) => h.id === activeHubId) || null;
  }, [showSourceHubs, activeHubId]);

  const selectedFactorMeta = useMemo(
    () => FACTORS.find((f) => f.key === selectedFactorTab) || FACTORS[0],
    [selectedFactorTab]
  );

  const exp1Results = useMemo(() => {
    const all = baselineRanked
      .map((s) => {
        const adjustedMt = Number(
          ((s.capacity_mt * exp1CapacityPct) / 100).toFixed(1)
        );
        const adjustedC =
          exp1CapacityPct === 100 ? s.c : scoreCapacityFromMt(adjustedMt);
        const trialScore = computeWeighted(
          { ...s, c: adjustedC },
          BASELINE_WEIGHTS
        ).total;
        const tier = classifySite(trialScore, s.w, s.f, s.e);
        return {
          ...s,
          adjustedMt,
          adjustedC,
          trialScore,
          scoreDelta: Number((trialScore - s.baseScore).toFixed(2)),
          tier,
        };
      })
      .sort((a, b) => b.trialScore - a.trialScore)
      .map((s, idx) => ({
        ...s,
        trialRank: idx + 1,
        rankChange: s.baseRank - (idx + 1),
      }));
    return exp1Top10Only ? all.filter((s) => s.baseRank <= 10) : all;
  }, [baselineRanked, exp1CapacityPct, exp1Top10Only]);

  const exp2Results = useMemo(() => {
    const all = baselineRanked
      .map((s) => {
        const transportCostPerTon = Number(
          (s.source_dist_mi * exp2RatePerTonMile).toFixed(1)
        );
        const adjustedP =
          exp2RatePerTonMile === 5
            ? s.p
            : scoreProximityFromCost(s.source_dist_mi, exp2RatePerTonMile);
        const trialScore = computeWeighted(
          { ...s, p: adjustedP },
          BASELINE_WEIGHTS
        ).total;
        const tier = classifySite(trialScore, s.w, s.f, s.e);
        return {
          ...s,
          transportCostPerTon,
          adjustedP,
          trialScore,
          scoreDelta: Number((trialScore - s.baseScore).toFixed(2)),
          tier,
        };
      })
      .sort((a, b) => b.trialScore - a.trialScore)
      .map((s, idx) => ({
        ...s,
        trialRank: idx + 1,
        rankChange: s.baseRank - (idx + 1),
      }));
    return exp2Top10Only ? all.filter((s) => s.baseRank <= 10) : all;
  }, [baselineRanked, exp2RatePerTonMile, exp2Top10Only]);

  const exp3Results = useMemo(() => {
    const all = baselineRanked
      .map((s) => {
        const trialScore = computeWeighted(s, activeWeights).total;
        const tier = classifySite(trialScore, s.w, s.f, s.e);
        return {
          ...s,
          trialScore,
          scoreDelta: Number((trialScore - s.baseScore).toFixed(2)),
          tier,
        };
      })
      .sort((a, b) => b.trialScore - a.trialScore)
      .map((s, idx) => ({
        ...s,
        trialRank: idx + 1,
        rankChange: s.baseRank - (idx + 1),
      }));
    return exp3Top10Only ? all.filter((s) => s.baseRank <= 10) : all;
  }, [baselineRanked, activeWeights, exp3Top10Only]);

  const aiContextSummary = useMemo(() => {
    const siteLines = enrichedSites
      .map(
        (s) =>
          `#${s.currentRank} ${s.site} (${s.county}, ${s.region}): score=${s.simScore.toFixed(2)}, cap=${s.capacity_mt}Mt, caprock="${s.caprock_desc}" (s=${s.s}), depth=${s.depth_ft}ft, wells=${s.well_density}/mi2, src=${s.source_dist_mi}mi, fault=${s.fault_dist_mi}mi, usdw=${s.usdw_dist_mi}mi, tier="${s.tier.name}", epa="${s.epa_status}", flags=[${s.flags.join('; ')}], notes="${s.classification}"`
      )
      .join('\n');

    const weightLine = FACTORS.map(
      (f) => `${f.label}=${Math.round((activeWeights[f.key] || 0) * 100)}%`
    ).join(', ');

    const calcBreakdownLine = calcResult.rows
      .map(
        (r) =>
          `${r.shortLabel}: score=${r.score.toFixed(1)}, w=${Math.round(r.weight * 100)}%, pts=${r.pts.toFixed(2)}`
      )
      .join(' | ');

    const exp1Top = exp1Results
      .slice(0, 3)
      .map((r) => `#${r.trialRank} ${r.site} (${r.trialScore.toFixed(2)})`)
      .join(', ');
    const exp2Top = exp2Results
      .slice(0, 3)
      .map((r) => `#${r.trialRank} ${r.site} (${r.trialScore.toFixed(2)})`)
      .join(', ');
    const exp3Top = exp3Results
      .slice(0, 3)
      .map((r) => `#${r.trialRank} ${r.site} (${r.trialScore.toFixed(2)})`)
      .join(', ');

    return [
      'Safety Note: Suitability rankings identify candidates for further scientific investigation only and do not verify geological safety or EPA Class VI / CalGEM injection approval.',
      `Active Weight Mode: ${weightPreset} (${weightLine})`,
      `Selected Calculator Field: ${currentValues.site} (${calcResult.total.toFixed(2)}/10, ${calcTier.name}) — ${calcBreakdownLine}`,
      `Exp 1 (Capacity ${exp1CapacityPct}%): Top 3 = ${exp1Top}`,
      `Exp 2 (Transport $${exp2RatePerTonMile}/ton/mi): Top 3 = ${exp2Top}`,
      `Exp 3 (Active Weights): Top 3 = ${exp3Top}`,
      'Sites:',
      siteLines,
    ].join('\n');
  }, [
    enrichedSites,
    activeWeights,
    weightPreset,
    currentValues.site,
    calcResult,
    calcTier.name,
    exp1CapacityPct,
    exp1Results,
    exp2RatePerTonMile,
    exp2Results,
    exp3Results,
  ]);

  async function submitAiQuestion(rawQuestion: string) {
    const q = rawQuestion.trim();
    if (!q || aiLoading) return;
    setAiLoading(true);
    setAiError('');
    try {
      const resp = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          context: aiContextSummary,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Request failed');
      setAiAnswer(data.answer || 'No response generated.');
      setAiQuestion('');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach /api/ask.';
      setAiError(message);
    } finally {
      setAiLoading(false);
    }
  }

  function handleResetAi() {
    setAiQuestion('');
    setAiAnswer('');
    setAiError('');
  }

  function handleAiFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitAiQuestion(aiQuestion);
  }

  const comparisonScenarios = useMemo<WeightPreset[]>(() => {
    if (weightPreset !== 'custom') return WEIGHT_PRESETS;
    return [
      ...WEIGHT_PRESETS,
      {
        id: 'custom',
        label: 'Custom Weights (Active)',
        purpose: 'User-defined weight distribution in sensitivity simulator',
        weights: customWeights,
      },
    ];
  }, [weightPreset, customWeights]);

  const passesScreening =
    calcFlags.length === 0 && currentValues.s >= 5.0;

  return (
    <>
      <header className="hero">
        <div className="wrap">
          <span className="hero-kicker">
            Geologic Carbon Sequestration Decision System
          </span>
          <h1>
            <span className="title-highlight">CarbonRank</span>: Central Valley
            CO₂ Storage Suitability &amp; Sensitivity Explorer
          </h1>
          <p>
            A seven-factor multi-criteria decision analysis (MCDA) model
            evaluating 29 depleted oil and gas fields and deep saline formations
            across California&apos;s Central Valley and Northern Delta Basin.
          </p>
          <div className="badge-row">
            <span className="badge">29 Central Valley Sites</span>
            <span className="badge">7 Weighted Criteria (0–10 Scale)</span>
            <span className="badge">Interactive Experiments 1, 2 &amp; 3</span>
            <span className="badge">
              AI Suitability Classifier &amp; Risk Screener
            </span>
          </div>
        </div>
      </header>

      <main className="wrap">
        <div className="nav-bar" role="tablist" aria-label="Main Sections">
          <button
            type="button"
            className={`nav-btn ${
              activeMainTab === 'explorer' ? 'active' : ''
            }`}
            onClick={() => setActiveMainTab('explorer')}
          >
            1. Site Calculator, AI Classifier &amp; 29-Site Inventory
          </button>
          <button
            type="button"
            className={`nav-btn ${
              activeMainTab === 'criteria' ? 'active' : ''
            }`}
            onClick={() => setActiveMainTab('criteria')}
          >
            2. 7 Weighted Criteria Tabs &amp; Scoring Matrix
          </button>
          <button
            type="button"
            className={`nav-btn ${
              activeMainTab === 'experiments' ? 'active' : ''
            }`}
            onClick={() => setActiveMainTab('experiments')}
          >
            3. Interactive Experiments 1–3 (Sensitivity Lab)
          </button>
        </div>

        {activeMainTab === 'explorer' && (
          <>
            <div className="grid-2">
              <section className="card" style={{ marginBottom: 0 }}>
                <h2>Interactive CarbonRank Calculator</h2>
                <p className="sub">
                  Load any of the 29 Central Valley sites or adjust factor
                  sliders (0–10) to see how geological, engineering, and
                  proximity criteria combine into a weighted score.
                </p>
                <div
                  style={{
                    display: 'flex',
                    gap: 8,
                    alignItems: 'center',
                    marginBottom: 14,
                    flexWrap: 'wrap',
                  }}
                >
                  <label
                    htmlFor="sitePreset"
                    style={{ fontSize: '0.86rem', fontWeight: 700 }}
                  >
                    Select Field:
                  </label>
                  <select
                    id="sitePreset"
                    value={selectedIndex}
                    onChange={(e) => handleSelectSite(Number(e.target.value))}
                  >
                    {SITES.map((s, i) => (
                      <option key={s.site} value={i}>
                        Dataset #{s.rank} — {s.site} ({s.county})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  {FACTORS.map((f) => {
                    const val = Number(currentValues[f.key] || 0);
                    const wPct = Math.round((activeWeights[f.key] || 0) * 100);
                    return (
                      <div className="slider-row" key={f.key}>
                        <div className="slider-top">
                          <span>
                            {f.label} ({wPct}%)
                          </span>
                          <span>{val.toFixed(1)} / 10</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="10"
                          step="0.1"
                          value={val}
                          onChange={(ev) =>
                            handleFactorChange(f.key, Number(ev.target.value))
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="card" style={{ marginBottom: 0 }}>
                <h2>Live Weighted Breakdown &amp; AI Classifier</h2>
                <div className="score-box">
                  <div>
                    <div
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color: 'var(--muted)',
                        textTransform: 'uppercase',
                      }}
                    >
                      Calculated CarbonRank Score (Max 10.00)
                    </div>
                    <div className="big-score">
                      {calcResult.total.toFixed(2)} / 10
                    </div>
                    <div
                      style={{
                        fontSize: '0.82rem',
                        color: 'var(--muted)',
                        marginTop: 2,
                      }}
                    >
                      Field: <strong>{currentValues.site}</strong> • Weight
                      Mode: <strong>{weightPreset.toUpperCase()}</strong>
                    </div>
                  </div>
                  <div className={`pill ${calcTier.cls}`}>{calcTier.name}</div>
                </div>

                {weightSumPct !== 100 && (
                  <div className="warn-note">
                    Weights currently sum to {weightSumPct}% (score capped at
                    10.00). Normalize or reset in Tab 2 for a 100% weight total.
                  </div>
                )}

                <div style={{ marginBottom: 12 }}>
                  <div
                    style={{
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      color: 'var(--primary)',
                      marginBottom: 6,
                    }}
                  >
                    Weighting Mode (Shared Across Calculator, Inventory &amp;
                    Exp. 3):
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {WEIGHT_PRESETS.map((wp) => (
                      <button
                        type="button"
                        key={wp.id}
                        className={`chip ${
                          weightPreset === wp.id ? 'active' : ''
                        }`}
                        onClick={() =>
                          wp.id === 'original'
                            ? handleResetBaselineWeights()
                            : setWeightPreset(wp.id)
                        }
                      >
                        {wp.label}
                      </button>
                    ))}
                  </div>
                </div>

                <table>
                  <thead>
                    <tr>
                      <th>Criterion</th>
                      <th>Weight</th>
                      <th>Score</th>
                      <th>Weighted Pts</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calcResult.rows.map((r) => (
                      <tr key={r.key}>
                        <td>{r.label}</td>
                        <td>{Math.round(r.weight * 100)}%</td>
                        <td>{r.score.toFixed(1)}</td>
                        <td>
                          <strong>{r.pts.toFixed(2)}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div style={{ marginTop: 12 }}>
                  {calcFlags.map((fl) => (
                    <span className="flag" key={fl}>
                      {fl}
                    </span>
                  ))}
                  {currentValues.s < 5.0 && (
                    <span className="flag">
                      Caprock score: {currentValues.s.toFixed(1)}/10
                    </span>
                  )}
                  <div style={{ marginTop: 6 }}>
                    {passesScreening ? (
                      <span
                        style={{
                          fontSize: '0.82rem',
                          color: '#15803d',
                          fontWeight: 700,
                        }}
                      >
                        ✓ Passes automated well-integrity, depth, fault, USDW
                        &amp; caprock screening checks
                      </span>
                    ) : (
                      <span
                        style={{
                          fontSize: '0.82rem',
                          color: '#991b1b',
                          fontWeight: 700,
                        }}
                      >
                        ✕ Screening attention required — review flagged
                        criteria above
                      </span>
                    )}
                  </div>
                </div>
              </section>
            </div>

            <section className="card">
              <h2>Ask CarbonRank AI</h2>
              <p className="sub">
                Ask questions about any of the 29 storage sites, EPA Class VI
                filings, risk flags, sensitivity experiments, or active weighting
                mode.
              </p>
              <p className="sub" style={{ fontSize: '0.82rem', marginTop: -6 }}>
                <strong>Screening note:</strong> Suitability tiers rank sites for
                further investigation only—they do not verify geological safety
                or EPA Class VI / CalGEM injection approval.
              </p>

              <div
                style={{
                  display: 'flex',
                  gap: 6,
                  flexWrap: 'wrap',
                  marginBottom: 12,
                }}
              >
                {SAMPLE_QUESTIONS.map((sample) => (
                  <button
                    type="button"
                    key={sample}
                    className="chip"
                    onClick={() => submitAiQuestion(sample)}
                  >
                    {sample}
                  </button>
                ))}
              </div>

              <form
                onSubmit={handleAiFormSubmit}
                style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
              >
                <input
                  type="text"
                  maxLength={500}
                  aria-label="Ask a question about Central Valley CO2 storage sites"
                  placeholder="Ask about capacity, caprock, well density, fault distance, or EPA status..."
                  value={aiQuestion}
                  onChange={(e) => setAiQuestion(e.target.value)}
                  style={{ flex: '1 1 320px' }}
                />
                <button
                  type="submit"
                  className="primary-btn"
                  disabled={aiLoading || !aiQuestion.trim()}
                >
                  {aiLoading ? 'Asking...' : 'Ask AI'}
                </button>
                <button
                  type="button"
                  className="chip"
                  onClick={handleResetAi}
                  disabled={
                    aiLoading || (!aiQuestion && !aiAnswer && !aiError)
                  }
                >
                  Reset
                </button>
              </form>

              {aiError && <div className="ai-error-box">{aiError}</div>}
              {aiAnswer && <div className="ai-answer-box">{aiAnswer}</div>}
            </section>

            <section className="card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                  marginBottom: 6,
                }}
              >
                <h2 style={{ marginBottom: 0 }}>
                  Interactive Central Valley Storage Fields, CO₂ Sources &amp;
                  AI Suitability Map
                </h2>
                <button
                  type="button"
                  className={`chip ${showSourceHubs ? 'active' : ''}`}
                  onClick={() => {
                    setShowSourceHubs((prev) => {
                      const next = !prev;
                      if (!next) setActiveHubId(null);
                      return next;
                    });
                  }}
                >
                  {showSourceHubs
                    ? 'Hide Regional Industry Sources'
                    : 'Show Regional Industry Sources'}
                </button>
              </div>
              <p className="sub">
                Click any storage marker to inspect its AI tier and linked
                basin hub, or click an industry source square to toggle its
                callout banner on and off.
              </p>

              <div className="map-layout">
                <div className="map-panel">
                  <svg
                    viewBox="0 0 480 505"
                    role="img"
                    aria-label="Central Valley storage fields and regional CO2 industry sources map"
                    style={{
                      width: '100%',
                      height: 'auto',
                      display: 'block',
                      background: '#faf8f3',
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                    }}
                  >
                    <path
                      d="M130 44 L202 44 L228 154 L274 262 L320 364 L298 422 L240 418 L210 322 L166 196 L114 124 Z"
                      fill="#eef2ea"
                      stroke="#94a3b8"
                      strokeWidth="1.4"
                    />

                    <line
                      x1="12"
                      y1="156"
                      x2="335"
                      y2="156"
                      stroke="#cbd5e1"
                      strokeDasharray="3 3"
                    />
                    <line
                      x1="12"
                      y1="298"
                      x2="345"
                      y2="298"
                      stroke="#cbd5e1"
                      strokeDasharray="3 3"
                    />

                    <g>
                      <text
                        x="14"
                        y="26"
                        fontSize="9.2"
                        fontWeight="800"
                        fill="#102a43"
                      >
                        NORTHERN VALLEY &amp; DELTA
                      </text>
                    </g>

                    <g>
                      <text
                        x="14"
                        y="172"
                        fontSize="9.2"
                        fontWeight="800"
                        fill="#102a43"
                      >
                        CENTRAL SAN JOAQUIN
                      </text>
                    </g>

                    <g>
                      <text
                        x="14"
                        y="320"
                        fontSize="9.2"
                        fontWeight="800"
                        fill="#102a43"
                      >
                        SOUTHERN KERN COUNTY
                      </text>
                    </g>

                    {activeMapSite && showSourceHubs && (
                      <line
                        x1={activeMapSite.coords.x}
                        y1={activeMapSite.coords.y}
                        x2={activeMapSite.hub.x}
                        y2={activeMapSite.hub.y}
                        stroke="#0284c7"
                        strokeWidth="1.8"
                        strokeDasharray="3 2"
                      />
                    )}

                    {filteredSites.map((item) => {
                      const isSelected = activeMapSite?.site === item.site;
                      const align = item.coords.align || 'start';
                      const textX =
                        align === 'end'
                          ? item.coords.lx - 4
                          : item.coords.lx + 4;
                      return (
                        <g
                          key={`callout-${item.site}`}
                          style={{ cursor: 'pointer' }}
                          onClick={() => handleMapSiteClick(item.site)}
                        >
                          <polyline
                            points={`${item.coords.x},${item.coords.y} ${item.coords.lx},${item.coords.ly} ${textX},${item.coords.ly}`}
                            fill="none"
                            stroke={isSelected ? '#0f172a' : '#64748b'}
                            strokeWidth={isSelected ? 1.4 : 0.85}
                            strokeOpacity={isSelected ? 0.95 : 0.65}
                          />
                          <text
                            x={align === 'end' ? textX - 2 : textX + 2}
                            y={item.coords.ly + 3}
                            textAnchor={align}
                            fontSize="8.8"
                            fontWeight={isSelected ? '800' : '600'}
                            fill={isSelected ? '#0f172a' : '#334155'}
                          >
                            {formatShortCallout(item.currentRank, item.site)}
                          </text>
                        </g>
                      );
                    })}

                    {showSourceHubs &&
                      SOURCE_HUBS.map((hub) => {
                        const isOutsideHub = hub.id === 'la-basin';
                        const isHubActive = activeHub?.id === hub.id;
                        return (
                          <g
                            key={hub.id}
                            style={{ cursor: 'pointer' }}
                            onClick={() => handleHubClick(hub.id)}
                          >
                            {!isOutsideHub && (
                              <line
                                x1={hub.x}
                                y1={hub.y}
                                x2={hub.lx}
                                y2={hub.ly}
                                stroke="#b45309"
                                strokeWidth={isHubActive ? 1.3 : 0.9}
                                strokeDasharray="2 2"
                              />
                            )}
                            <rect
                              x={hub.x - 4}
                              y={hub.y - 4}
                              width="8"
                              height="8"
                              fill={isHubActive ? '#78350f' : '#b45309'}
                              stroke={isHubActive ? '#fef3c7' : '#ffffff'}
                              strokeWidth={isHubActive ? 1.5 : 0.9}
                            />
                            <text
                              x={
                                isOutsideHub
                                  ? hub.x + 6
                                  : hub.lx > hub.x
                                  ? hub.lx + 3
                                  : hub.lx - 3
                              }
                              y={isOutsideHub ? hub.y + 3 : hub.ly + 3}
                              textAnchor={
                                isOutsideHub
                                  ? 'start'
                                  : hub.lx > hub.x
                                  ? 'start'
                                  : 'end'
                              }
                              fontSize="8.8"
                              fontWeight={isHubActive ? '800' : '700'}
                              fill={isHubActive ? '#78350f' : '#92400e'}
                            >
                              {hub.label}
                            </text>
                          </g>
                        );
                      })}

                    {filteredSites.map((item) => {
                      const isSelected = activeMapSite?.site === item.site;
                      const radius = getMarkerRadius(item.capacity_mt);
                      const fill = getTierColor(item.tier.name);
                      return (
                        <g
                          key={`dot-${item.site}`}
                          style={{ cursor: 'pointer' }}
                          onClick={() => handleMapSiteClick(item.site)}
                        >
                          <circle
                            cx={item.coords.x}
                            cy={item.coords.y}
                            r={radius}
                            fill={fill}
                            fillOpacity={0.92}
                            stroke={isSelected ? '#0f172a' : '#ffffff'}
                            strokeWidth={isSelected ? 2.2 : 1.1}
                          />
                        </g>
                      );
                    })}

                    {activeHub && (
                      <g
                        style={{ cursor: 'pointer' }}
                        onClick={() => setActiveHubId(null)}
                      >
                        <rect
                          x="12"
                          y="456"
                          width="334"
                          height="36"
                          rx="6"
                          fill="#fffbeb"
                          stroke="#f59e0b"
                          strokeWidth="1.1"
                        />
                        <text
                          x="20"
                          y="470"
                          fontSize="8.6"
                          fontWeight="800"
                          fill="#92400e"
                        >
                          INDUSTRY SOURCE: {activeHub.label.toUpperCase()} (
                          {activeHub.region}) • CLICK TO HIDE
                        </text>
                        <text
                          x="20"
                          y="483"
                          fontSize="8.2"
                          fontWeight="600"
                          fill="#78350f"
                        >
                          {activeHub.industries}
                        </text>
                      </g>
                    )}
                  </svg>

                  <div className="map-legend">
                    <span className="legend-item">
                      <span
                        className="dot"
                        style={{ background: '#0f766e' }}
                      />
                      Tier 1
                    </span>
                    <span className="legend-item">
                      <span
                        className="dot"
                        style={{ background: '#d97706' }}
                      />
                      Tier 2
                    </span>
                    <span className="legend-item">
                      <span
                        className="dot"
                        style={{ background: '#dc2626' }}
                      />
                      Tier 3
                    </span>
                    <span className="legend-item">
                      <span
                        style={{
                          width: 9,
                          height: 9,
                          background: '#b45309',
                          display: 'inline-block',
                        }}
                      />
                      Industry Source Hub (Click to toggle)
                    </span>
                  </div>
                </div>

                <div className="site-detail-card">
                  {activeMapSite ? (
                    <>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: 8,
                          flexWrap: 'wrap',
                        }}
                      >
                        <div>
                          <div
                            style={{
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              color: 'var(--muted)',
                              textTransform: 'uppercase',
                            }}
                          >
                            Selected Map Site • Score Rank #
                            {activeMapSite.currentRank}
                          </div>
                          <h3 style={{ fontSize: '1.2rem', marginTop: 2 }}>
                            {activeMapSite.site} ({activeMapSite.county})
                          </h3>
                        </div>
                        <span className={`pill ${activeMapSite.tier.cls}`}>
                          {activeMapSite.tier.name}
                        </span>
                      </div>

                      <p className="sub" style={{ marginTop: 6 }}>
                        {activeMapSite.classification}
                      </p>

                      <div className="kpi-strip">
                        <div className="kpi">
                          <div className="kpi-label">Weighted Score</div>
                          <div className="kpi-val">
                            {activeMapSite.simScore.toFixed(2)} / 10
                          </div>
                        </div>
                        <div className="kpi">
                          <div className="kpi-label">Storage Capacity</div>
                          <div className="kpi-val">
                            {activeMapSite.capacity_mt} Mt
                          </div>
                        </div>
                        <div className="kpi">
                          <div className="kpi-label">Nearest Source</div>
                          <div className="kpi-val">
                            {activeMapSite.source_dist_mi} mi
                          </div>
                        </div>
                      </div>

                      <div
                        style={{
                          fontSize: '0.85rem',
                          display: 'grid',
                          gap: 6,
                          marginBottom: 12,
                        }}
                      >
                        <div>
                          <strong>Region:</strong> {activeMapSite.region}
                        </div>
                        <div>
                          <strong>CO₂ Source Hub:</strong>{' '}
                          {activeMapSite.hub.label} (
                          {activeMapSite.source_dist_mi} mi est. distance)
                        </div>
                        {activeHub && (
                          <div>
                            <strong>
                              Active Hub Industries ({activeHub.label}):
                            </strong>{' '}
                            {activeHub.industries}
                          </div>
                        )}
                        <div>
                          <strong>Caprock Seal:</strong>{' '}
                          {activeMapSite.caprock_desc}
                        </div>
                        <div>
                          <strong>EPA Class VI Status:</strong>{' '}
                          {activeMapSite.epaSummary} —{' '}
                          {activeMapSite.epa_status}
                        </div>
                      </div>

                      <div>
                        {activeMapSite.flags.length > 0 ? (
                          activeMapSite.flags.map((fl) => (
                            <span className="flag" key={fl}>
                              {fl}
                            </span>
                          ))
                        ) : (
                          <span
                            style={{
                              fontSize: '0.82rem',
                              color: '#15803d',
                              fontWeight: 700,
                            }}
                          >
                            ✓ No automated screening risk flags
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="sub" style={{ marginBottom: 0 }}>
                      No sites match the current map filters.
                    </p>
                  )}
                </div>
              </div>
            </section>

            <section className="card">
              <h2>
                Full 29-Site Central Valley Inventory, AI Suitability Tier &amp;
                Risk Flags
              </h2>
              <p className="sub">
                Search by field or county, filter by AI suitability tier, EPA
                Class VI filing status, or regional hub, and test how different
                factor weighting modes shift the full 29-site leaderboard.
              </p>
              <div
                style={{
                  display: 'flex',
                  gap: 10,
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  marginBottom: 14,
                }}
              >
                <input
                  type="text"
                  placeholder="Search field or county..."
                  style={{ minWidth: 210 }}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <select
                  aria-label="Filter by AI Suitability Tier"
                  value={tierFilter}
                  onChange={(e) => setTierFilter(e.target.value)}
                >
                  <option value="ALL">All AI Suitability Tiers</option>
                  <option value="Tier 1">Tier 1: High Potential</option>
                  <option value="Tier 2">Tier 2: Needs Detailed Study</option>
                  <option value="Tier 3">Tier 3: High Risk / Unsuitable</option>
                </select>
                <select
                  aria-label="Filter by EPA Class VI Permit Status"
                  value={epaFilter}
                  onChange={(e) => setEpaFilter(e.target.value)}
                >
                  <option value="ALL">All EPA Class VI Statuses</option>
                  <option value="EPA Class VI: Permit Issued">
                    EPA Class VI: Permit Issued
                  </option>
                  <option value="EPA Class VI: Under Review">
                    EPA Class VI: Under Review
                  </option>
                  <option value="EPA Class VI: No Filing Found">
                    EPA Class VI: No Filing Found
                  </option>
                </select>
                <select
                  aria-label="Filter by Storage Region"
                  value={regionFilter}
                  onChange={(e) => setRegionFilter(e.target.value)}
                >
                  <option value="ALL">All 3 Storage Regions</option>
                  <option value="Southern Kern County">
                    Southern Kern County
                  </option>
                  <option value="Central San Joaquin Valley">
                    Central San Joaquin Valley
                  </option>
                  <option value="Northern Valley & Delta">
                    Northern Valley &amp; Delta
                  </option>
                </select>
                {hasActiveFilters && (
                  <button
                    type="button"
                    className="chip"
                    onClick={() => {
                      setSearchQuery('');
                      setTierFilter('ALL');
                      setRegionFilter('ALL');
                      setEpaFilter('ALL');
                    }}
                  >
                    Reset Filters
                  </button>
                )}
                <span
                  style={{
                    marginLeft: 'auto',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    color: 'var(--muted)',
                  }}
                >
                  Showing {filteredSites.length} of {SITES.length} sites
                </span>
              </div>

              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Storage Field &amp; EPA Class VI Status</th>
                      <th>Region &amp; County</th>
                      <th>Cap (Mt)</th>
                      <th>Depth (ft)</th>
                      <th>Wells/mi²</th>
                      <th>Score</th>
                      <th>AI Suitability Tier</th>
                      <th>Risk Flags</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSites.map((item) => (
                      <tr
                        key={item.site}
                        onClick={() => handleMapSiteClick(item.site)}
                        style={{ cursor: 'pointer' }}
                      >
                        <td>
                          <strong>#{item.currentRank}</strong>{' '}
                          {item.currentRank !== item.baseRank && (
                            <span
                              style={{
                                color: 'var(--muted)',
                                fontSize: '0.75rem',
                              }}
                            >
                              (base #{item.baseRank})
                            </span>
                          )}
                        </td>
                        <td>
                          <strong>{item.site}</strong>
                          <br />
                          <span
                            style={{
                              color: 'var(--muted)',
                              fontSize: '0.77rem',
                            }}
                          >
                            {item.epaSummary} — {item.epa_status}
                          </span>
                        </td>
                        <td>
                          <strong>{item.region}</strong>
                          <br />
                          <span
                            style={{
                              color: 'var(--muted)',
                              fontSize: '0.77rem',
                            }}
                          >
                            {item.county}
                          </span>
                        </td>
                        <td>{item.capacity_mt}</td>
                        <td>{item.depth_ft.toLocaleString()}</td>
                        <td>{item.well_density}</td>
                        <td>
                          <strong>{item.simScore.toFixed(2)}</strong>
                        </td>
                        <td>
                          <span className={`pill ${item.tier.cls}`}>
                            {item.tier.name}
                          </span>
                        </td>
                        <td>
                          {item.flags.length > 0
                            ? item.flags.map((fl) => (
                                <span className="flag" key={fl}>
                                  {fl}
                                </span>
                              ))
                            : '—'}
                        </td>
                      </tr>
                    ))}
                    {filteredSites.length === 0 && (
                      <tr>
                        <td
                          colSpan={9}
                          style={{
                            textAlign: 'center',
                            padding: 20,
                            color: 'var(--muted)',
                          }}
                        >
                          No matching Central Valley sites found for the current
                          filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {activeMainTab === 'criteria' && (
          <section className="card">
            <h2>7 Weighted Criteria Tabs &amp; MCDA Scoring Matrix</h2>
            <p className="sub">
              Select any of the seven evaluation criteria below to inspect its
              scoring rubric (0–10), scientific rationale, source citations, and
              site-by-site scores across all 29 fields.
            </p>

            <div
              className="factor-tabs"
              role="tablist"
              aria-label="7 Weighted Criteria"
            >
              {FACTORS.map((f) => (
                <button
                  type="button"
                  key={f.key}
                  className={`chip ${
                    selectedFactorTab === f.key ? 'active' : ''
                  }`}
                  onClick={() => setSelectedFactorTab(f.key)}
                >
                  {f.label} ({Math.round((activeWeights[f.key] || 0) * 100)}%)
                </button>
              ))}
            </div>

            <div className="grid-2">
              <div
                className="card"
                style={{ marginBottom: 0, background: '#f8fafc' }}
              >
                <h3>
                  {selectedFactorMeta.label} — Weight:{' '}
                  {Math.round(
                    (activeWeights[selectedFactorMeta.key] || 0) * 100
                  )}
                  %
                </h3>
                <p className="sub" style={{ marginBottom: 8 }}>
                  <strong>Scientific Basis:</strong>{' '}
                  {selectedFactorMeta.scientificBasis}
                </p>
                <p className="sub">
                  <strong>Primary Sources:</strong>{' '}
                  {selectedFactorMeta.relatedSources}
                </p>
                <table>
                  <thead>
                    <tr>
                      <th>Score Band</th>
                      <th>CarbonRank Scoring Rule</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <span className="pill t3">Poor (0–2)</span>
                      </td>
                      <td>{selectedFactorMeta.rubric.poor}</td>
                    </tr>
                    <tr>
                      <td>
                        <span className="pill t2">Fair (3–5)</span>
                      </td>
                      <td>{selectedFactorMeta.rubric.fair}</td>
                    </tr>
                    <tr>
                      <td>
                        <span className="pill t1">Good (6–8)</span>
                      </td>
                      <td>{selectedFactorMeta.rubric.good}</td>
                    </tr>
                    <tr>
                      <td>
                        <span className="pill t1">Excellent (9–10)</span>
                      </td>
                      <td>{selectedFactorMeta.rubric.excellent}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="card" style={{ marginBottom: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <h3 style={{ marginBottom: 0 }}>
                    Custom Weight Distribution (Total: {weightSumPct}%)
                  </h3>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {weightSumPct !== 100 && (
                      <button
                        type="button"
                        className="chip"
                        onClick={handleNormalizeCustomWeights}
                      >
                        Normalize to 100%
                      </button>
                    )}
                    <button
                      type="button"
                      className="chip"
                      onClick={handleResetBaselineWeights}
                    >
                      Reset Baseline
                    </button>
                  </div>
                </div>
                <p className="sub" style={{ marginTop: 6 }}>
                  Adjust factor weights (%) to see how shifting priorities
                  affects weighted contributions. (Baseline weights sum to
                  100%.)
                </p>
                {FACTORS.map((f) => {
                  const pct = Math.round((activeWeights[f.key] || 0) * 100);
                  return (
                    <div className="slider-row" key={f.key}>
                      <div className="slider-top">
                        <span>{f.label}</span>
                        <span>{pct}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="60"
                        step="1"
                        value={pct}
                        onChange={(e) =>
                          handleCustomWeightChange(
                            f.key,
                            Number(e.target.value)
                          )
                        }
                      />
                    </div>
                  );
                })}
                {weightSumPct !== 100 && (
                  <div
                    style={{
                      color: 'var(--danger)',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                    }}
                  >
                    Note: Weights currently sum to {weightSumPct}%. Adjust
                    sliders or click Normalize to 100%.
                  </div>
                )}
              </div>
            </div>

            <div style={{ marginTop: 18 }}>
              <h3>All 29 Sites Ranked by {selectedFactorMeta.label}</h3>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Criterion Rank</th>
                      <th>Field / Basin Unit</th>
                      <th>Region</th>
                      <th>{selectedFactorMeta.label} Score (0–10)</th>
                      <th>Weighted Points</th>
                      <th>Geological &amp; Engineering Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...SITES]
                      .sort(
                        (a, b) =>
                          b[selectedFactorMeta.key] - a[selectedFactorMeta.key]
                      )
                      .map((s, i) => {
                        const sc = Number(s[selectedFactorMeta.key] || 0);
                        const w = Number(
                          activeWeights[selectedFactorMeta.key] || 0
                        );
                        return (
                          <tr key={s.site}>
                            <td>
                              <strong>#{i + 1}</strong>
                            </td>
                            <td>
                              <strong>{s.site}</strong> ({s.county})
                            </td>
                            <td>{s.region}</td>
                            <td>
                              <strong>{sc.toFixed(1)}</strong>
                            </td>
                            <td>{(sc * w).toFixed(2)}</td>
                            <td>{s.classification}</td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {activeMainTab === 'experiments' && (
          <>
            <div
              className="exp-selector"
              role="tablist"
              aria-label="Experiments 1 to 3"
            >
              <button
                type="button"
                className={`exp-card-btn ${
                  activeExperimentTab === 'exp1' ? 'active' : ''
                }`}
                onClick={() => setActiveExperimentTab('exp1')}
              >
                <span className="exp-tag">Experiment 1</span>
                <h3>Storage Capacity Uncertainty</h3>
                <p className="sub" style={{ marginBottom: 0 }}>
                  Test 50% (low), 80% (reduced), 100% (baseline), and 120%
                  (high) capacity scenarios using a live slider or trial
                  presets.
                </p>
              </button>

              <button
                type="button"
                className={`exp-card-btn ${
                  activeExperimentTab === 'exp2' ? 'active' : ''
                }`}
                onClick={() => setActiveExperimentTab('exp2')}
              >
                <span className="exp-tag">Experiment 2</span>
                <h3>Distance-Based Transport Costs</h3>
                <p className="sub" style={{ marginBottom: 0 }}>
                  Simulate $15, $5, and $0 per ton per mile pipeline rates and
                  explore the interactive source-distance cost calculator.
                </p>
              </button>

              <button
                type="button"
                className={`exp-card-btn ${
                  activeExperimentTab === 'exp3' ? 'active' : ''
                }`}
                onClick={() => setActiveExperimentTab('exp3')}
              >
                <span className="exp-tag">Experiment 3</span>
                <h3>Factor-Weight Sensitivity</h3>
                <p className="sub" style={{ marginBottom: 0 }}>
                  Compare Original, Equal, Safety-Focused, Capacity-Focused, and
                  Custom weighting models while holding geology constant.
                </p>
              </button>
            </div>

            {activeExperimentTab === 'exp1' && (
              <section className="card">
                <h2>Experiment 1: Storage Capacity Sensitivity Simulator</h2>
                <p className="sub">
                  Adjust estimated storage capacity from{' '}
                  <strong>30% to 150%</strong> of baseline while keeping the
                  other six factors and baseline weights unchanged.
                </p>

                <div
                  style={{
                    display: 'flex',
                    gap: 8,
                    flexWrap: 'wrap',
                    marginBottom: 14,
                  }}
                >
                  {[
                    { label: 'Trial 1: 50% (Low-Capacity Scenario)', pct: 50 },
                    { label: 'Trial 2: 80% (Moderately Reduced)', pct: 80 },
                    { label: 'Baseline: 100% (Baseline Estimate)', pct: 100 },
                    {
                      label: 'Trial 3: 120% (High-Capacity Scenario)',
                      pct: 120,
                    },
                  ].map((preset) => (
                    <button
                      type="button"
                      key={preset.pct}
                      className={`chip ${
                        exp1CapacityPct === preset.pct ? 'active' : ''
                      }`}
                      onClick={() => setExp1CapacityPct(preset.pct)}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="grid-2" style={{ alignItems: 'center' }}>
                  <div className="slider-row" style={{ marginBottom: 0 }}>
                    <div className="slider-top">
                      <span>Storage Capacity Multiplier</span>
                      <span>{exp1CapacityPct}% of Baseline Estimate</span>
                    </div>
                    <input
                      type="range"
                      min="30"
                      max="150"
                      step="5"
                      value={exp1CapacityPct}
                      onChange={(e) =>
                        setExp1CapacityPct(Number(e.target.value))
                      }
                    />
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                      gap: 8,
                    }}
                  >
                    <button
                      type="button"
                      className={`chip ${exp1Top10Only ? 'active' : ''}`}
                      onClick={() => setExp1Top10Only(true)}
                    >
                      Baseline Top 10 Fields
                    </button>
                    <button
                      type="button"
                      className={`chip ${!exp1Top10Only ? 'active' : ''}`}
                      onClick={() => setExp1Top10Only(false)}
                    >
                      All 29 Fields
                    </button>
                  </div>
                </div>

                <div className="kpi-strip" style={{ marginTop: 14 }}>
                  <div className="kpi">
                    <div className="kpi-label">Active Capacity Scenario</div>
                    <div className="kpi-val">{exp1CapacityPct}%</div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-label">#1 Ranked Site</div>
                    <div className="kpi-val">{exp1Results[0]?.site}</div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-label">#1 Trial Score</div>
                    <div className="kpi-val">
                      {exp1Results[0]?.trialScore.toFixed(2)} / 10
                    </div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-label">Elk Hills Status</div>
                    <div className="kpi-val">
                      Rank #
                      {exp1Results.find((r) => r.site === 'Elk Hills')
                        ?.trialRank ?? 1}
                    </div>
                  </div>
                </div>

                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Trial Rank</th>
                        <th>Rank Shift</th>
                        <th>Storage Field</th>
                        <th>Baseline Mt → Adjusted Mt</th>
                        <th>Capacity Score</th>
                        <th>Baseline → Trial Score</th>
                        <th>AI Tier</th>
                      </tr>
                    </thead>
                    <tbody>
                      {exp1Results.map((r) => (
                        <tr key={r.site}>
                          <td>
                            <strong>#{r.trialRank}</strong>{' '}
                            <span
                              style={{
                                color: 'var(--muted)',
                                fontSize: '0.76rem',
                              }}
                            >
                              (base #{r.baseRank})
                            </span>
                          </td>
                          <td>
                            {r.rankChange > 0 ? (
                              <span className="delta-up">
                                ▲ +{r.rankChange}
                              </span>
                            ) : r.rankChange < 0 ? (
                              <span className="delta-down">
                                ▼ {r.rankChange}
                              </span>
                            ) : (
                              <span className="delta-flat">— 0</span>
                            )}
                          </td>
                          <td>
                            <strong>{r.site}</strong>
                          </td>
                          <td>
                            {r.capacity_mt} Mt →{' '}
                            <strong>{r.adjustedMt} Mt</strong>
                          </td>
                          <td>{r.adjustedC.toFixed(1)} / 10</td>
                          <td>
                            {r.baseScore.toFixed(2)} →{' '}
                            <strong>{r.trialScore.toFixed(2)}</strong>{' '}
                            <span
                              className={
                                r.scoreDelta > 0
                                  ? 'delta-up'
                                  : r.scoreDelta < 0
                                  ? 'delta-down'
                                  : 'delta-flat'
                              }
                            >
                              (
                              {r.scoreDelta >= 0
                                ? `+${r.scoreDelta.toFixed(2)}`
                                : r.scoreDelta.toFixed(2)}
                              )
                            </span>
                          </td>
                          <td>
                            <span className={`pill ${r.tier.cls}`}>
                              {r.tier.name}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {activeExperimentTab === 'exp2' && (
              <section className="card">
                <h2>
                  Experiment 2: Distance-Based Transportation Cost Simulator
                </h2>
                <p className="sub">
                  Keep storage capacity and all geological factors at baseline
                  while testing how per-ton-mile transportation costs ($0 to
                  $20/ton/mile) shift Source Proximity scores and overall
                  rankings.
                </p>

                <div
                  style={{
                    display: 'flex',
                    gap: 8,
                    flexWrap: 'wrap',
                    marginBottom: 14,
                  }}
                >
                  {[
                    {
                      label: 'Trial 1: High-Cost ($15 / ton / mile)',
                      rate: 15,
                    },
                    {
                      label: 'Trial 2: Reduced-Cost ($5 / ton / mile)',
                      rate: 5,
                    },
                    { label: 'Trial 3: Zero-Cost ($0 / ton / mile)', rate: 0 },
                  ].map((preset) => (
                    <button
                      type="button"
                      key={preset.rate}
                      className={`chip ${
                        exp2RatePerTonMile === preset.rate ? 'active' : ''
                      }`}
                      onClick={() => setExp2RatePerTonMile(preset.rate)}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="grid-2">
                  <div
                    className="card"
                    style={{ marginBottom: 0, background: '#f8fafc' }}
                  >
                    <h3>Pipeline Rate Control</h3>
                    <div className="slider-row">
                      <div className="slider-top">
                        <span>Assumed Transportation Rate</span>
                        <span>${exp2RatePerTonMile} / ton / mile</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="20"
                        step="1"
                        value={exp2RatePerTonMile}
                        onChange={(e) =>
                          setExp2RatePerTonMile(Number(e.target.value))
                        }
                      />
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                      <button
                        type="button"
                        className={`chip ${exp2Top10Only ? 'active' : ''}`}
                        onClick={() => setExp2Top10Only(true)}
                      >
                        Baseline Top 10 Fields
                      </button>
                      <button
                        type="button"
                        className={`chip ${!exp2Top10Only ? 'active' : ''}`}
                        onClick={() => setExp2Top10Only(false)}
                      >
                        All 29 Fields
                      </button>
                    </div>
                  </div>

                  <div
                    className="card"
                    style={{
                      marginBottom: 0,
                      background: '#f0fdfa',
                      borderColor: '#99f6e4',
                    }}
                  >
                    <h3>Interactive Source-Distance Cost Demonstration</h3>
                    <div className="slider-row">
                      <div className="slider-top">
                        <span>Illustrative Source Distance</span>
                        <span>{exp2DemoDistance} miles</span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="60"
                        step="1"
                        value={exp2DemoDistance}
                        onChange={(e) =>
                          setExp2DemoDistance(Number(e.target.value))
                        }
                      />
                    </div>
                    <div
                      style={{ fontSize: '0.84rem', display: 'grid', gap: 4 }}
                    >
                      <div>
                        • High-Cost ($15/ton/mi):{' '}
                        <strong>
                          ${(exp2DemoDistance * 15).toLocaleString()} / ton
                        </strong>
                      </div>
                      <div>
                        • Reduced-Cost ($5/ton/mi):{' '}
                        <strong>
                          ${(exp2DemoDistance * 5).toLocaleString()} / ton
                        </strong>
                      </div>
                      <div>
                        • Zero-Cost ($0/ton/mi): <strong>$0 / ton</strong>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="kpi-strip" style={{ marginTop: 14 }}>
                  <div className="kpi">
                    <div className="kpi-label">Transport Rate</div>
                    <div className="kpi-val">${exp2RatePerTonMile}/ton/mi</div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-label">#1 Ranked Site</div>
                    <div className="kpi-val">{exp2Results[0]?.site}</div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-label">#1 Trial Score</div>
                    <div className="kpi-val">
                      {exp2Results[0]?.trialScore.toFixed(2)} / 10
                    </div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-label">Elk Hills Distance</div>
                    <div className="kpi-val">2.5 miles (#1)</div>
                  </div>
                </div>

                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Trial Rank</th>
                        <th>Rank Shift</th>
                        <th>Storage Field</th>
                        <th>Source Dist.</th>
                        <th>Implied Cost/Ton</th>
                        <th>Proximity Score</th>
                        <th>Baseline → Trial Score</th>
                        <th>AI Tier</th>
                      </tr>
                    </thead>
                    <tbody>
                      {exp2Results.map((r) => (
                        <tr key={r.site}>
                          <td>
                            <strong>#{r.trialRank}</strong>{' '}
                            <span
                              style={{
                                color: 'var(--muted)',
                                fontSize: '0.76rem',
                              }}
                            >
                              (base #{r.baseRank})
                            </span>
                          </td>
                          <td>
                            {r.rankChange > 0 ? (
                              <span className="delta-up">
                                ▲ +{r.rankChange}
                              </span>
                            ) : r.rankChange < 0 ? (
                              <span className="delta-down">
                                ▼ {r.rankChange}
                              </span>
                            ) : (
                              <span className="delta-flat">— 0</span>
                            )}
                          </td>
                          <td>
                            <strong>{r.site}</strong>
                          </td>
                          <td>{r.source_dist_mi} mi</td>
                          <td>${r.transportCostPerTon.toFixed(1)} / ton</td>
                          <td>{r.adjustedP.toFixed(2)} / 10</td>
                          <td>
                            {r.baseScore.toFixed(2)} →{' '}
                            <strong>{r.trialScore.toFixed(2)}</strong>{' '}
                            <span
                              className={
                                r.scoreDelta > 0
                                  ? 'delta-up'
                                  : r.scoreDelta < 0
                                  ? 'delta-down'
                                  : 'delta-flat'
                              }
                            >
                              (
                              {r.scoreDelta >= 0
                                ? `+${r.scoreDelta.toFixed(2)}`
                                : r.scoreDelta.toFixed(2)}
                              )
                            </span>
                          </td>
                          <td>
                            <span className={`pill ${r.tier.cls}`}>
                              {r.tier.name}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {activeExperimentTab === 'exp3' && (
              <section className="card">
                <h2>Experiment 3: Factor-Weight Sensitivity Simulator</h2>
                <p className="sub">
                  Research Question:{' '}
                  <em>
                    Does Elk Hills remain the highest-ranked site when the
                    relative importance of different geological and risk factors
                    changes?
                  </em>{' '}
                  Underlying geological data remain unchanged while weights
                  shift across scenarios.
                </p>

                <div
                  style={{
                    display: 'flex',
                    gap: 8,
                    flexWrap: 'wrap',
                    marginBottom: 14,
                  }}
                >
                  {WEIGHT_PRESETS.map((wp) => (
                    <button
                      type="button"
                      key={wp.id}
                      className={`chip ${
                        weightPreset === wp.id ? 'active' : ''
                      }`}
                      onClick={() =>
                        wp.id === 'original'
                          ? handleResetBaselineWeights()
                          : setWeightPreset(wp.id)
                      }
                    >
                      {wp.label}
                    </button>
                  ))}
                  {weightPreset === 'custom' && (
                    <button type="button" className="chip active">
                      Custom Weights ({weightSumPct}%)
                    </button>
                  )}
                  <button
                    type="button"
                    className={`chip ${exp3Top10Only ? 'active' : ''}`}
                    onClick={() => setExp3Top10Only(true)}
                  >
                    Baseline Top 10 Fields
                  </button>
                  <button
                    type="button"
                    className={`chip ${!exp3Top10Only ? 'active' : ''}`}
                    onClick={() => setExp3Top10Only(false)}
                  >
                    All 29 Fields
                  </button>
                </div>

                <div className="kpi-strip">
                  <div className="kpi">
                    <div className="kpi-label">Active Weight Scenario</div>
                    <div className="kpi-val" style={{ fontSize: '1.05rem' }}>
                      {weightPreset === 'custom'
                        ? `Custom Weights (${weightSumPct}%)`
                        : WEIGHT_PRESETS.find((w) => w.id === weightPreset)
                            ?.label || 'Original CarbonRank'}
                    </div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-label">#1 Ranked Site</div>
                    <div className="kpi-val">{exp3Results[0]?.site}</div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-label">#1 Weighted Score</div>
                    <div className="kpi-val">
                      {exp3Results[0]?.trialScore.toFixed(2)} / 10
                    </div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-label">Total Weight Sum</div>
                    <div className="kpi-val">{weightSumPct}%</div>
                  </div>
                </div>

                <div style={{ marginBottom: 14 }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Scenario</th>
                        <th>Scientific Purpose</th>
                        <th>Weight Split (C / S / D / W / P / F / E)</th>
                        <th>#1 Winner</th>
                        <th>#1 Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comparisonScenarios.map((wp) => {
                        const top = [...baselineRanked]
                          .map((s) => ({
                            site: s.site,
                            score: computeWeighted(s, wp.weights).total,
                          }))
                          .sort((a, b) => b.score - a.score)[0];
                        const splitStr = FACTORS.map(
                          (f) => `${Math.round(wp.weights[f.key] * 100)}%`
                        ).join(' / ');
                        return (
                          <tr key={wp.id}>
                            <td>
                              <strong>{wp.label}</strong>
                            </td>
                            <td>{wp.purpose}</td>
                            <td style={{ fontSize: '0.78rem' }}>{splitStr}</td>
                            <td>
                              <strong>{top.site}</strong>
                            </td>
                            <td>
                              <strong>{top.score.toFixed(2)} / 10</strong>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Scenario Rank</th>
                        <th>Rank Shift</th>
                        <th>Storage Field</th>
                        <th>County</th>
                        <th>Baseline → Scenario Score</th>
                        <th>AI Suitability Tier</th>
                      </tr>
                    </thead>
                    <tbody>
                      {exp3Results.map((r) => (
                        <tr key={r.site}>
                          <td>
                            <strong>#{r.trialRank}</strong>{' '}
                            <span
                              style={{
                                color: 'var(--muted)',
                                fontSize: '0.76rem',
                              }}
                            >
                              (base #{r.baseRank})
                            </span>
                          </td>
                          <td>
                            {r.rankChange > 0 ? (
                              <span className="delta-up">
                                ▲ +{r.rankChange}
                              </span>
                            ) : r.rankChange < 0 ? (
                              <span className="delta-down">
                                ▼ {r.rankChange}
                              </span>
                            ) : (
                              <span className="delta-flat">— 0</span>
                            )}
                          </td>
                          <td>
                            <strong>{r.site}</strong>
                          </td>
                          <td>{r.county}</td>
                          <td>
                            {r.baseScore.toFixed(2)} →{' '}
                            <strong>{r.trialScore.toFixed(2)}</strong>{' '}
                            <span
                              className={
                                r.scoreDelta > 0
                                  ? 'delta-up'
                                  : r.scoreDelta < 0
                                  ? 'delta-down'
                                  : 'delta-flat'
                              }
                            >
                              (
                              {r.scoreDelta >= 0
                                ? `+${r.scoreDelta.toFixed(2)}`
                                : r.scoreDelta.toFixed(2)}
                              )
                            </span>
                          </td>
                          <td>
                            <span className={`pill ${r.tier.cls}`}>
                              {r.tier.name}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </>
  );
}
