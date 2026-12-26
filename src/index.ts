#!/usr/bin/env node

/**
 * GTEx Portal MCP Server
 * 
 * Provides comprehensive access to GTEx (Genotype-Tissue Expression) genomics data
 * through 23 tools across three categories:
 * - Expression Analysis: Gene expression patterns and tissue specificity
 * - Association Analysis: eQTL/sQTL analysis and genetic associations
 * - Reference/Dataset: Gene/variant lookups and metadata
 */

import type { Tool } from '@modelcontextprotocol/sdk/types.js';
import { AjvJsonSchemaValidator } from '@modelcontextprotocol/sdk/validation/ajv';
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

// Import our handler classes
import { ExpressionHandlers } from "./handlers/expression-handlers.js";
import { AssociationHandlers } from "./handlers/association-handlers.js";
import { ReferenceHandlers } from "./handlers/reference-handlers.js";

/**
 * Create an MCP server for GTEx Portal API access
 */
const server = new Server(
  {
    name: "gtex-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Initialize handlers (they create their own API clients internally)
const expressionHandlers = new ExpressionHandlers();
const associationHandlers = new AssociationHandlers();
const referenceHandlers = new ReferenceHandlers();

/**
 * Handler that lists all available GTEx tools
 */
function listTools(): { tools: Tool[] } {
  return {
    tools: [
      // Expression Analysis Tools (7 tools)
      {
        name: "get_gene_expression",
        description: "Get gene expression data across tissues for a specific gene",
        inputSchema: {
          type: "object",
          properties: {
            gencodeId: {
              type: "string",
              description: "GENCODE gene ID (e.g., ENSG00000223972.5)"
            },
            datasetId: {
              type: "string", 
              description: "GTEx dataset ID (default: gtex_v8)",
              default: "gtex_v8"
            }
          },
          required: ["gencodeId"]
        }
      },
      {
        name: "get_median_gene_expression",
        description: "Get median gene expression levels across tissues",
        inputSchema: {
          type: "object",
          properties: {
            gencodeId: {
              type: "string",
              description: "GENCODE gene ID (e.g., ENSG00000223972.5)"
            },
            datasetId: {
              type: "string",
              description: "GTEx dataset ID (default: gtex_v8)",
              default: "gtex_v8"
            }
          },
          required: ["gencodeId"]
        }
      },
      {
        name: "get_top_expressed_genes",
        description: "Get top expressed genes in a specific tissue",
        inputSchema: {
          type: "object",
          properties: {
            tissueSiteDetailId: {
              type: "string", 
              description: "Tissue site detail ID (e.g., Muscle_Skeletal, Brain_Cortex)"
            },
            filterMtGenes: {
              type: "boolean",
              description: "Filter out mitochondrial genes (default: true)",
              default: true
            },
            datasetId: {
              type: "string",
              description: "GTEx dataset ID (default: gtex_v8)",
              default: "gtex_v8"
            }
          },
          required: ["tissueSiteDetailId"]
        }
      },
      {
        name: "get_tissue_specific_genes",
        description: "Get genes with tissue-specific expression patterns",
        inputSchema: {
          type: "object",
          properties: {
            tissueSiteDetailId: {
              type: "string",
              description: "Tissue site detail ID (e.g., Muscle_Skeletal, Brain_Cortex)"
            },
            datasetId: {
              type: "string",
              description: "GTEx dataset ID (default: gtex_v8)", 
              default: "gtex_v8"
            }
          },
          required: ["tissueSiteDetailId"]
        }
      },
      {
        name: "get_clustered_expression",
        description: "Get clustered gene expression data for visualization",
        inputSchema: {
          type: "object",
          properties: {
            gencodeIds: {
              type: "array",
              items: { type: "string" },
              description: "Array of GENCODE gene IDs"
            },
            datasetId: {
              type: "string",
              description: "GTEx dataset ID (default: gtex_v8)",
              default: "gtex_v8"
            }
          },
          required: ["gencodeIds"]
        }
      },
      {
        name: "calculate_expression_correlation",
        description: "Calculate expression correlation between genes across tissues",
        inputSchema: {
          type: "object",
          properties: {
            gencodeIds: {
              type: "array", 
              items: { type: "string" },
              description: "Array of GENCODE gene IDs to compare"
            },
            datasetId: {
              type: "string",
              description: "GTEx dataset ID (default: gtex_v8)",
              default: "gtex_v8"
            }
          },
          required: ["gencodeIds"]
        }
      },
      {
        name: "get_differential_expression",
        description: "Get differential gene expression between tissue groups",
        inputSchema: {
          type: "object",
          properties: {
            gencodeId: {
              type: "string",
              description: "GENCODE gene ID (e.g., ENSG00000223972.5)"
            },
            comparisonGroups: {
              type: "array",
              items: { type: "string" },
              description: "Array of tissue groups to compare"
            },
            datasetId: {
              type: "string",
              description: "GTEx dataset ID (default: gtex_v8)",
              default: "gtex_v8" 
            }
          },
          required: ["gencodeId", "comparisonGroups"]
        }
      },

      // Association Analysis Tools (6 tools)  
      {
        name: "get_eqtl_genes",
        description: "List eQTL genes for a tissue.",
        inputSchema: {
          type: "object",
          properties: {
            tissueSiteDetailId: {
              type: "string",
              description: "Tissue site detail ID"
            },
            page: { type: "integer", minimum: 0, maximum: 1000000, default: 0 },
            pageSize: { type: "integer", minimum: 1, maximum: 250, default: 250 },
            datasetId: {
              type: "string",
              description: "GTEx dataset ID (default: gtex_v8)",
              default: "gtex_v8"
            }
          },
          required: ["tissueSiteDetailId"]
        }
      },
      {
        name: "get_single_tissue_eqtls", 
        description: "Get single-tissue eQTL results for a gene",
        inputSchema: {
          type: "object",
          properties: {
            gencodeId: {
              type: "string",
              description: "GENCODE gene ID (e.g., ENSG00000223972.5)"
            },
            tissueSiteDetailId: {
              type: "string",
              description: "Tissue site detail ID (e.g., Muscle_Skeletal, Brain_Cortex)"
            },
            datasetId: {
              type: "string",
              description: "GTEx dataset ID (default: gtex_v8)",
              default: "gtex_v8"
            }
          },
          required: ["gencodeId", "tissueSiteDetailId"]
        }
      },
      {
        name: "calculate_dynamic_eqtl",
        description: "Calculate a dynamic eQTL for one tissue",
        inputSchema: {
          type: "object",
          properties: {
            gencodeId: {
              type: "string", 
              description: "GENCODE gene ID (e.g., ENSG00000223972.5)"
            },
            snpId: {
              type: "string",
              description: "SNP ID (rs number or variant ID)"
            },
            tissueSiteDetailIds: {
              type: "array",
              items: { type: "string" },
              minItems: 1,
              maxItems: 1,
              description: "One tissue site detail ID per request"
            },
            datasetId: {
              type: "string",
              description: "GTEx dataset ID (default: gtex_v8)",
              default: "gtex_v8"
            }
          },
          required: ["gencodeId", "snpId", "tissueSiteDetailIds"]
        }
      },
      {
        name: "get_multi_tissue_eqtls",
        description: "Get multi-tissue eQTL meta-analysis results", 
        inputSchema: {
          type: "object",
          properties: {
            gencodeId: {
              type: "string",
              description: "GENCODE gene ID (e.g., ENSG00000223972.5)"
            },
            datasetId: {
              type: "string",
              description: "GTEx dataset ID (default: gtex_v8)",
              default: "gtex_v8"
            }
          },
          required: ["gencodeId"]
        }
      },
      {
        name: "get_sqtl_results",
        description: "List sQTL genes for a tissue.",
        inputSchema: {
          type: "object",
          properties: {
            tissueSiteDetailId: {
              type: "string",
              description: "Tissue site detail ID"
            },
            page: { type: "integer", minimum: 0, maximum: 1000000, default: 0 },
            pageSize: { type: "integer", minimum: 1, maximum: 250, default: 250 },
            datasetId: {
              type: "string",
              description: "GTEx dataset ID (default: gtex_v8)",
              default: "gtex_v8"
            }
          },
          required: ["tissueSiteDetailId"]
        }
      },
      {
        name: "analyze_ld_structure",
        description: "Summarise nearby variants on the central page (up to 124 bp either side). Does not calculate linkage disequilibrium.",
        inputSchema: {
          type: "object",
          properties: {
            chr: {
              type: "string",
              description: "Chromosome (e.g., chr1, chr2, chrX)"
            },
            position: {
              type: "integer",
              description: "Genomic position (1-based)"
            },
            windowSize: {
              type: "integer",
              description: "Requested radius in bases. The central page checks up to 124 bases on each side.",
              minimum: 0,
              default: 124
            },
          },
          required: ["chr", "position"]
        }
      },

      // Reference/Dataset Tools (10 tools)
      {
        name: "search_genes",
        description: "Search for genes by symbol, name, or description",
        inputSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "Search query (gene symbol, name, or description)"
            },
            page: {
              type: "integer",
              description: "Page number for pagination (default: 0)",
              default: 0
            },
            pageSize: {
              type: "integer",
              description: "Number of results per page (default: 250)",
              default: 250
            }
          },
          required: ["query"]
        }
      },
      {
        name: "get_gene_info",
        description: "Get detailed information about a specific gene",
        inputSchema: {
          type: "object",
          properties: {
            gencodeId: {
              type: "string",
              description: "GENCODE gene ID (e.g., ENSG00000223972.5)"
            },
            geneSymbol: {
              type: "string",
              description: "Gene symbol (alternative to gencodeId)"
            }
          }
        }
      },
      {
        name: "get_variants",
        description: "Get variants from up to 250 consecutive positions, starting at start. Continue at the next coordinate shown for longer regions.",
        inputSchema: {
          type: "object",
          properties: {
            chr: {
              type: "string",
              description: "Chromosome (e.g., chr1, chr2, chrX)"
            },
            start: {
              type: "integer",
              description: "Start position (1-based)"
            },
            end: {
              type: "integer",
              description: "End position (1-based)"
            },
            datasetId: {
              type: "string",
              description: "GTEx dataset ID (default: gtex_v8)",
              default: "gtex_v8"
            }
          },
          required: ["chr", "start", "end"]
        }
      },
      {
        name: "get_tissue_info",
        description: "Get information about GTEx tissues and sample counts",
        inputSchema: {
          type: "object",
          properties: {
            tissueIds: {
              type: "array",
              items: { type: "string", minLength: 1 },
              minItems: 1,
              description: "Optional list of tissue site detail IDs to include in the summary"
            },
            datasetId: {
              type: "string",
              description: "GTEx dataset ID (default: gtex_v8)",
              default: "gtex_v8"
            }
          }
        }
      },
      {
        name: "get_sample_info",
        description: "Get GTEx sample metadata and demographics",
        inputSchema: {
          type: "object",
          properties: {
            tissueSiteDetailId: {
              type: "string",
              description: "Tissue site detail ID (optional, for tissue-specific samples)"
            },
            datasetId: {
              type: "string", 
              description: "GTEx dataset ID (default: gtex_v8)",
              default: "gtex_v8"
            }
          }
        }
      },
      {
        name: "get_subject_phenotypes",
        description: "Get subject phenotype data and demographics",
        inputSchema: {
          type: "object",
          properties: {
            subjectId: {
              type: "string",
              description: "GTEx subject ID (optional, for specific subject)"
            },
            datasetId: {
              type: "string",
              description: "GTEx dataset ID (default: gtex_v8)", 
              default: "gtex_v8"
            }
          }
        }
      },
      {
        name: "validate_gene_id",
        description: "Validate and normalize gene identifiers",
        inputSchema: {
          type: "object",
          properties: {
            geneId: {
              type: "string",
              description: "Gene ID to validate (GENCODE ID or gene symbol)"
            }
          },
          required: ["geneId"]
        }
      },
      {
        name: "validate_variant_id", 
        description: "Validate variant identifiers and genomic coordinates",
        inputSchema: {
          type: "object",
          properties: {
            variantId: {
              type: "string",
              description: "Variant ID to validate (rs number or variant ID)"
            }
          },
          required: ["variantId"]
        }
      },
      {
        name: "get_dataset_info",
        description: "Get information about available GTEx datasets",
        inputSchema: {
          type: "object",
          properties: {
            datasetId: {
              type: "string",
              description: "Specific dataset ID (optional, returns all if not provided)"
            }
          }
        }
      },
      {
        name: "search_transcripts",
        description: "Search for gene transcripts and isoforms",
        inputSchema: {
          type: "object",
          properties: {
            gencodeId: {
              type: "string",
              description: "GENCODE gene ID (e.g., ENSG00000223972.5)"
            },
          },
          required: ["gencodeId"]
        }
      },
    ]
  };
}

const catalog = listTools();
server.setRequestHandler(ListToolsRequestSchema, async () => catalog);
const ajv = new AjvJsonSchemaValidator();
const validators = new Map(catalog.tools.map(tool => [
  tool.name, ajv.getValidator({ ...tool.inputSchema, additionalProperties: false }),
]));

/**
 * Handler for tool calls - routes to appropriate handler based on tool name
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (name === 'search_transcripts' && args?.transcriptType !== undefined) {
      throw new Error('GTEx does not report transcript biotypes. Omit transcriptType.');
    }
    const check = validators.get(name)?.(args ?? {});
    if (check && !check.valid) throw new Error(check.errorMessage);
    // Expression Analysis Tools
    if (name === "get_gene_expression") {
      return await expressionHandlers.getGeneExpression({
        geneIds: args?.gencodeId ? [args.gencodeId] : [],
        datasetId: args?.datasetId
      });
    }
    if (name === "get_median_gene_expression") {
      return await expressionHandlers.getMedianGeneExpression({
        geneIds: args?.gencodeId ? [args.gencodeId] : [],
        datasetId: args?.datasetId
      });
    }
    if (name === "get_top_expressed_genes") {
      return await expressionHandlers.getTopExpressedGenes({
        tissueId: args?.tissueSiteDetailId,
        filterMtGene: args?.filterMtGenes,
        datasetId: args?.datasetId
      });
    }
    if (name === "get_tissue_specific_genes") {
      return await expressionHandlers.getTissueSpecificGenes({
        tissueId: args?.tissueSiteDetailId,
        datasetId: args?.datasetId
      });
    }
    if (name === "get_clustered_expression") {
      return await expressionHandlers.getClusteredExpression({
        geneIds: args?.gencodeIds || [],
        datasetId: args?.datasetId
      });
    }
    if (name === "calculate_expression_correlation") {
      return await expressionHandlers.calculateExpressionCorrelation({
        geneIds: args?.gencodeIds || [],
        datasetId: args?.datasetId
      });
    }
    if (name === "get_differential_expression") {
      return await expressionHandlers.getDifferentialExpression({
        geneId: args?.gencodeId,
        comparisonGroups: args?.comparisonGroups || [],
        datasetId: args?.datasetId
      });
    }

    // Association Analysis Tools
    if (name === "get_eqtl_genes") {
      return await associationHandlers.getEQTLGenes({
        tissueIds: args?.tissueSiteDetailId ? [args.tissueSiteDetailId] : undefined,
        page: args?.page,
        itemsPerPage: args?.pageSize,
        datasetId: args?.datasetId
      });
    }
    if (name === "get_single_tissue_eqtls") {
      return await associationHandlers.getSingleTissueEQTLs({
        geneIds: args?.gencodeId ? [args.gencodeId] : undefined,
        tissueIds: args?.tissueSiteDetailId ? [args.tissueSiteDetailId] : undefined,
        datasetId: args?.datasetId
      });
    }
    if (name === "calculate_dynamic_eqtl") {
      return await associationHandlers.calculateDynamicEQTL({
        geneId: args?.gencodeId,
        variantId: args?.snpId,
        tissueId: (args?.tissueSiteDetailIds as string[] | undefined)?.[0],
        datasetId: args?.datasetId
      });
    }
    if (name === "get_multi_tissue_eqtls") {
      return await associationHandlers.getMultiTissueEQTLs({
        geneId: args?.gencodeId,
        datasetId: args?.datasetId
      });
    }
    if (name === "get_sqtl_results") {
      return await associationHandlers.getSQTLGenes({
        tissueIds: args?.tissueSiteDetailId ? [args.tissueSiteDetailId] : undefined,
        page: args?.page,
        itemsPerPage: args?.pageSize,
        datasetId: args?.datasetId
      });
    }
    if (name === "analyze_ld_structure") {
      return await associationHandlers.analyzeLDStructure({
        chr: args?.chr,
        position: args?.position,
        windowSize: args?.windowSize,
      });
    }

    // Reference/Dataset Tools
    if (name === "search_genes") {
      return await referenceHandlers.searchGenes({
        query: args?.query,
        page: args?.page,
        itemsPerPage: args?.pageSize
      });
    }
    if (name === "get_gene_info") {
      return await referenceHandlers.getGeneInfo({
        geneIds: args?.gencodeId ? [args.gencodeId] : (args?.geneSymbol ? [args.geneSymbol] : [])
      });
    }
    if (name === "get_variants") {
      if (Number(args?.start) < 1 || Number(args?.end) < Number(args?.start)) {
        throw new Error('Expected positive positions in ascending order');
      }
      return await referenceHandlers.getVariants({
        chromosome: args?.chr,
        start: args?.start,
        end: args?.end,
        datasetId: args?.datasetId
      });
    }
    if (name === "get_tissue_info") {
      return await referenceHandlers.getTissueInfo({
        tissueIds: args?.tissueIds,
        datasetId: args?.datasetId
      });
    }
    if (name === "get_sample_info") {
      return await referenceHandlers.getSamples({
        tissueIds: args?.tissueSiteDetailId ? [args.tissueSiteDetailId] : undefined,
        datasetId: args?.datasetId
      });
    }
    if (name === "get_subject_phenotypes") {
      return await referenceHandlers.getSubjects({
        subjectIds: args?.subjectId ? [args.subjectId] : undefined,
        datasetId: args?.datasetId
      });
    }
    if (name === "validate_gene_id") {
      return await referenceHandlers.validateIds({
        ids: [args?.geneId],
        type: 'gene'
      });
    }
    if (name === "validate_variant_id") {
      if (!args?.variantId) throw new Error('variantId is required');
      return await referenceHandlers.validateIds({
        ids: [args?.variantId],
        type: 'variant'
      });
    }
    if (name === "get_dataset_info") {
      return await referenceHandlers.getDatasetInfo({
        datasetId: args?.datasetId
      });
    }
    if (name === "search_transcripts") {
      return await referenceHandlers.getTranscripts({
        geneId: args?.gencodeId
      });
    }
    throw new Error(`Unknown tool: ${name}`);

  } catch (error) {
    return {
      content: [{
        type: "text",
        text: `Error executing ${name}: ${error instanceof Error ? error.message : 'Unknown error'}`
      }],
      isError: true
    };
  }
});

/**
 * Start the server using stdio transport
 */
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("GTEx Portal MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
