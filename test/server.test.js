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
