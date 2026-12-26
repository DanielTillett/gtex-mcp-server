# Unofficial GTEx MCP server

Read tissue metadata and compare reported gene expression across tissues.

Use the tissue IDs that the server returns. Keep the dataset version and expression units with the result.

## Connect a client

Use Node.js 26 or later. Run these commands in the repository directory.

```sh
npm ci
npm test
```

Replace `/absolute/path/to` with the directory that contains your checkout. Add this entry to your client’s Model Context Protocol (MCP) configuration. The client starts the server over standard input and output.

```json
{
  "mcpServers": {
    "gtex": {
      "command": "node",
      "args": [
        "/absolute/path/to/gtex-mcp-server/build/index.js"
      ]
    }
  }
}
```

## Try a request

Select `get_tissue_info` in your MCP client. Pass this JSON as the tool arguments.

```json
{}
```

## Use with BioClaw

Set `GTEX_MCP_SERVER_PATH` in BioClaw’s `.env` to the absolute path of this checkout. Run `npm run test:genomics` from BioClaw to check the [whole suite](https://github.com/DanielTillett/bioclaw/blob/main/docs/servers.md). Prepare the other servers in the suite first.

`search_transcripts` returns the available transcripts across pages. GTEx supplies a feature label, not a transcript biotype. Omit `transcriptType`, which older releases accepted but ignored.

## Operation reference

The server exposes 23 tools and 23 operations.

These tools take arguments directly. Use `tools/list` for the full schema. A dash means that the schema has no required fields.

| Tool | Required fields |
| --- | --- |
| `get_gene_expression` | `gencodeId` |
| `get_median_gene_expression` | `gencodeId` |
| `get_top_expressed_genes` | `tissueSiteDetailId` |
| `get_tissue_specific_genes` | `tissueSiteDetailId` |
| `get_clustered_expression` | `gencodeIds` |
| `calculate_expression_correlation` | `gencodeIds` |
| `get_differential_expression` | `gencodeId`, `comparisonGroups` |
| `get_eqtl_genes` | `tissueSiteDetailId` |
| `get_single_tissue_eqtls` | `gencodeId`, `tissueSiteDetailId` |
| `calculate_dynamic_eqtl` | `gencodeId`, `snpId`, `tissueSiteDetailIds` |
| `get_multi_tissue_eqtls` | `gencodeId` |
| `get_sqtl_results` | `tissueSiteDetailId` |
| `analyze_ld_structure` | `chr`, `position` |
| `search_genes` | `query` |
| `get_gene_info` | — |
| `get_variants` | `chr`, `start`, `end` |
| `get_tissue_info` | — |
| `get_sample_info` | — |
| `get_subject_phenotypes` | — |
| `validate_gene_id` | `geneId` |
| `validate_variant_id` | `variantId` |
| `get_dataset_info` | — |
| `search_transcripts` | `gencodeId` |

## Available tools

### Expression Analysis Tools (7 tools)
- `get_gene_expression` - Get gene expression data across tissues for specific genes
- `get_median_gene_expression` - Get median gene expression levels across tissues
- `get_top_expressed_genes` - Get top expressed genes in specific tissues
- `get_tissue_specific_genes` - Get genes with tissue-specific expression patterns
- `get_clustered_expression` - Get clustered gene expression data for visualization
- `calculate_expression_correlation` - Calculate Pearson correlation between genes across tissues
- `get_differential_expression` - Get differential gene expression between tissue groups

### Association Analysis Tools (6 tools)
- `get_eqtl_genes` - List eQTL genes for a tissue
- `get_single_tissue_eqtls` - Get single-tissue eQTL results for genes
- `calculate_dynamic_eqtl` - Calculate a dynamic eQTL for one tissue
- `get_multi_tissue_eqtls` - Get multi-tissue eQTL meta-analysis results
- `get_sqtl_results` - List sQTL genes for a tissue
- `analyze_ld_structure` - Summarise nearby variants without calculating linkage disequilibrium. The central page covers up to 124 positions on either side of the query and reports its exact bounds.

### Reference/Dataset Tools (10 tools)
- `search_genes` - Search for genes by symbol, name, or description
- `get_gene_info` - Get detailed information about specific genes
- `get_variants` - Get genetic variants in a genomic region. Each call checks up to 250 consecutive positions. For longer intervals, use the next start coordinate shown in the response.
- `get_tissue_info` - Get information about GTEx tissues and sample counts
- `get_sample_info` - Get GTEx sample metadata and demographics
- `get_subject_phenotypes` - Get subject phenotype data and demographics
- `validate_gene_id` - Validate and normalize gene identifiers
- `validate_variant_id` - Validate variant identifiers and genomic coordinates
- `get_dataset_info` - Get information about available GTEx datasets
- `search_transcripts` - Search for gene transcripts and isoforms

## Examples

### Search for Genes
```
Search for genes related to "BRCA1" or "insulin signaling"
```

### Gene Expression Analysis
```
Get median gene expression for ENSG00000012048.20 (BRCA1) across all tissues
```

### Tissue-Specific Analysis
```
Find tissue-specific genes in Brain_Cortex and compare with Muscle_Skeletal
```

### eQTL Analysis
```
List the first page of eQTL genes for Whole_Blood
```

### Expression Correlation
```
Calculate expression correlation between BRCA1 and BRCA2 across tissues
```

## Research applications

This server enables comprehensive genomics research including:

- **Tissue Expression Profiling**: Identify genes with tissue-specific or tissue-enriched expression
- **Co-expression Analysis**: Find genes with correlated expression patterns
- **eQTL Mapping**: Discover expression quantitative trait loci and regulatory variants
- **Comparative Genomics**: Compare expression across different tissue types
- **Variant Analysis**: Explore genetic variation and its impact on gene expression

## Data source

This server connects to the GTEx Portal API v2:
- **Base URL**: https://gtexportal.org/api/v2/
- **Documentation**: https://gtexportal.org/api/v2/redoc
- **Data**: GTEx v8 dataset (15,201 RNA-Seq samples from 54 tissues, 948 donors)
- **Genome Build**: GRCh38/hg38

## Data types and formats

### Gene Identifiers
- **GENCODE IDs**: e.g., `ENSG00000012048.20` (BRCA1)
- **Gene Symbols**: e.g., `BRCA1`, `TP53`, `INSR`

### Tissue Identifiers
- **Tissue Site Detail IDs**: e.g., `Muscle_Skeletal`, `Brain_Cortex`, `Heart_Left_Ventricle`
- Use `get_tissue_info` tool to see all 54 available tissues

### Genomic Coordinates
- **Chromosome**: e.g., `chr17`, `chrX`, `chrY`
- **Positions**: 1-based genomic coordinates
- **Genome Build**: GRCh38/hg38

### Expression Values
- **Units**: TPM (Transcripts Per Million)
- **Statistics**: Mean, median, standard deviation across samples
- **Detection**: Percentage of samples with detectable expression

## References

- [GTEx Portal](https://gtexportal.org/) - Main GTEx data portal
- [GTEx API Documentation](https://gtexportal.org/api/v2/redoc) - Complete API reference
- [Model Context Protocol](https://modelcontextprotocol.io/) - MCP specification
- [GTEx Consortium Nature Paper](https://www.nature.com/articles/s41588-017-0004-9) - Primary publication
- [GTEx Analysis Methods](https://www.gtexportal.org/home/documentationPage#staticTextAnalysisMethods) - Statistical methods

## Data limitations

This release omits the earlier simulated Gene Ontology annotations and approximate coordinate offsets. Neither represented a database result. The nearby variant report describes distance and density only and does not calculate linkage disequilibrium.

## License

MIT License - Feel free to use, modify, and distribute for research and commercial applications.

---

*This server bridges the GTEx Portal's extensive genomics database with the Model Context Protocol, enabling powerful genomics analysis through AI assistants.*
