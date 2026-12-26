import axios from 'axios';

axios.defaults.adapter = async config => {
  const { url } = config;
  if (url.startsWith('/reference/transcript?')) {
    const page = Number(new URL(url, 'https://example.org').searchParams.get('page'));
    return { config, data: {
      data: [{ transcriptId: 'T' + page, geneSymbol: 'Example', featureType: 'transcript',
        start: 10, end: 20, chromosome: '1', strand: '+', source: 'test' }],
      paging_info: { page, numberOfPages: 2, totalNumberOfItems: 2 },
    } };
  }
  if (url.startsWith('/dataset/tissueSiteDetail')) {
    // Liver and Lung share GENE1, so their three counts cover only two distinct eGenes.
    const eGenes = { Liver: ['GENE1'], Lung: ['GENE1', 'GENE2'], Spleen: ['GENE3', 'GENE4', 'GENE5', 'GENE6'] };
    const ages = { count: 5, ageMin: 20, ageMax: 70, ageMean: 50 };
    const samples = { totalCount: 10, female: ages, male: ages };
    return { config, data: { data: Object.entries(eGenes).map(([id, genes]) => ({
      tissueSiteDetailId: id, tissueSiteDetail: id, datasetId: 'gtex_v8',
      hasEGenes: true, eGeneCount: genes.length, hasSGenes: id !== 'Spleen', sGeneCount: 1,
      expressedGeneCount: 100, rnaSeqSampleSummary: samples, eqtlSampleSummary: samples,
    })) } };
  }
  if (url.startsWith('/association/dyneqtl?')) {
    if (url.includes('broken')) return { config, data: { error: 'failed' } };
    return { config, data: {
      data: [], genotypes: [], error: 0.025, gencodeId: 'GENE', geneSymbol: 'Example',
      variantId: 'variant', pValue: 0.3, tStatistic: 1, pValueThreshold: null,
      maf: 0.1, nes: 0.3, homoRefCount: 2, hetCount: 1, homoAltCount: 1
    } };
  }
  if (url.startsWith('/dataset/variant?chromosome') || url.includes('&chromosome=')) {
    const positions = new URL(url, 'https://example.org').searchParams.getAll('pos');
    if (positions.length > 250) throw new Error('Unbounded request');
    const row = { variantId: 'interior', pos: 150, chromosome: 'chr1', datasetId: 'gtex_v8', ref: 'A', alt: 'T' };
    return { config, data: { data: positions.includes('150') ? [row] : [] } };
  }
  if (url.includes('bad')) throw new axios.AxiosError('invalid', 'ERR_BAD_REQUEST', config, null,
    { status: 422, statusText: 'Invalid' });
  if (url.includes('outage')) throw new axios.AxiosError('unavailable', 'ERR_BAD_RESPONSE', config, null,
    { status: 500, statusText: 'Outage' });
  if (url.includes('malformed')) return { config, data: { message: 'maintenance' } };
  if (url.includes('/reference/gene?')) return { config, data: {
    data: [{ gencodeId: 'another', geneSymbol: 'example' }],
  } };
  if (url.includes('/dataset/variant?snpId=rs1')) return { config, data: { data: [{ snpId: 'rs1' }] } };
  if (url.includes('geneSearch')) return { config, data: { data: [] } };
  if (url.includes('metadata/dataset')) return { config, data: [] };
  throw new Error('Unexpected route');

};
