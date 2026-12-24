import axios from 'axios';

axios.defaults.adapter = async config => {
  const { url } = config;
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
