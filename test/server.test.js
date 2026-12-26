import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const client = new Client({ name: 'test', version: '1' });
before(async () => {
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: ['--import', './fixtures/api.js', 'build/index.js'],
  }));
  const { tools } = await client.listTools();
  assert.ok(tools.some(tool => tool.name === 'search_genes'));
});
after(() => client.close());

async function call(method, args) {
  const result = await client.callTool({ name: method, arguments: args });
  const text = result.content[0].text;
  if (result.isError) throw new Error(text);
  return text;
}

test('keeps transport errors distinct from empty searches', async () => {
  assert.match(await call('search_genes', { query: 'example' }), /No genes/i);
  await assert.rejects(call('search_genes', { query: 'bad' }), /Validation Error/);
  await assert.rejects(call('get_gene_expression', {}), /gencodeId/);
});

test('does not advertise simulated annotations or coordinate conversions', async () => {
  const { tools } = await client.listTools();
  assert.equal(tools.some(t => ['get_gene_ontology', 'convert_coordinates'].includes(t.name)), false);
  await assert.rejects(call('convert_coordinates', {}), /Unknown tool/);
});

test('validates symbols and rs IDs without converting outages to invalid results', async () => {
  assert.match(await call('validate_gene_id', { geneId: 'EXAMPLE' }), /Valid Gene IDs/);
  assert.match(await call('validate_variant_id', { variantId: 'rs1' }), /Valid Variant IDs/);
  await assert.rejects(call('validate_gene_id', { geneId: 'outage' }), /500|Server Error/);
  await assert.rejects(call('validate_variant_id', { variantId: 'outage' }), /500|Server Error/);
  await assert.rejects(call('search_genes', { query: 'malformed' }), /Invalid GTEx/);
});

test('treats numeric dynamic eQTL error as data and rejects error envelopes', async () => {
  const args = { gencodeId: 'GENE', snpId: 'variant', tissueSiteDetailIds: ['Liver'] };
  const result = await call('calculate_dynamic_eqtl', args);
  assert.match(result, /Reported error: 0\.025/);
  assert.doesNotMatch(result, /Calculation Error/);
  assert.match(result, /Significance not assessed/);
  await assert.rejects(call('calculate_dynamic_eqtl', { ...args, snpId: 'broken' }), /Invalid GTEx/);
});

test('queries interior positions and reports coverage on populated and empty pages', async () => {
  const args = { chr: 'chr1', start: 100, end: 200 };
  assert.match(await call('get_variants', args), /interior/);
  assert.match(await call('get_variants', { ...args, end: 999 }), /Continue at start=350/);
  assert.match(await call('get_variants', { ...args, start: 200, end: 999 }), /Continue at start=450/);
  const nearby = await call('analyze_ld_structure', { chr: 'chr1', position: 150, windowSize: 100000 });
  assert.match(nearby, /interior/);
  assert.match(nearby, /outer positions not checked/);
  assert.doesNotMatch(nearby, /Density by Distance|kb/i);
  await assert.rejects(call('analyze_ld_structure', { chr: 'chr1', position: 150, windowSize: -1 }), /window size|minimum|>= 0/);
});

test('collects all transcript pages and rejects unsupported biotype filters', async () => {
  const args = { gencodeId: 'ENSG00000141510.16' };
  const result = await call('search_transcripts', args);
  assert.match(result, /Total transcripts: 2/);
  assert.match(result, /T1/);
  await assert.rejects(call('search_transcripts', {
    ...args, transcriptType: 'protein_coding',
  }), /Omit transcriptType/);
});
