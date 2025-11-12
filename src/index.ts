#!/usr/bin/env node

/**
 * CMS Data.gov MCP Server
 *
 * An MCP server that provides access to CMS (Centers for Medicare & Medicaid Services)
 * healthcare data from data.cms.gov.
 *
 * This server provides tools for:
 * - Searching CMS datasets
 * - Getting dataset metadata
 * - Querying dataset records
 * - Getting dataset statistics
 * - Obtaining CSV download links
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
  ErrorCode,
  McpError,
} from "@modelcontextprotocol/sdk/types.js";
import axios from "axios";

// CMS API Configuration
const CMS_BASE_URL = "https://data.cms.gov/data-api/v1";
const CMS_CATALOG_URL = "https://data.cms.gov/data.json";

// Types for CMS data structures
interface CMSDataset {
  identifier: string;
  title: string;
  description: string;
  keyword?: string[];
  theme?: string[];
  distribution: Array<{
    "@type": string;
    mediaType?: string;
    format?: string;
    downloadURL?: string;
    accessURL?: string;
  }>;
  landingPage?: string;
  issued?: string;
  modified?: string;
  publisher?: {
    name: string;
  };
}

interface CMSCatalog {
  dataset: CMSDataset[];
}

/**
 * Main MCP Server class for CMS Data.gov
 */
class CMSDataGovServer {
  private server: Server;
  private catalog: CMSCatalog | null = null;
  private catalogLoadTime: number = 0;
  private readonly CATALOG_CACHE_MS = 3600000; // 1 hour

  constructor() {
    this.server = new Server(
      {
        name: "cms-datagov-mcp-server",
        version: "1.0.0",
      },
      {
        capabilities: {
          resources: {},
          tools: {},
        },
      }
    );

    this.setupHandlers();
    this.setupErrorHandling();
  }

  /**
   * Setup error handling
   */
  private setupErrorHandling(): void {
    this.server.onerror = (error) => {
      console.error("[MCP Error]", error);
    };

    process.on("SIGINT", async () => {
      await this.server.close();
      process.exit(0);
    });
  }

  /**
   * Setup all request handlers
   */
  private setupHandlers(): void {
    this.setupResourceHandlers();
    this.setupToolHandlers();
  }

  /**
   * Setup resource handlers for cms:// URIs
   */
  private setupResourceHandlers(): void {
    // List available resources
    this.server.setRequestHandler(ListResourcesRequestSchema, async () => {
      return {
        resources: [
          {
            uri: "cms://datasets",
            name: "CMS Datasets Catalog",
            description: "Browse all available CMS datasets",
            mimeType: "application/json",
          },
        ],
      };
    });

    // Read resource content
    this.server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
      const uri = request.params.uri;

      if (uri === "cms://datasets") {
        await this.loadCatalog();
        return {
          contents: [
            {
              uri,
              mimeType: "application/json",
              text: JSON.stringify(this.catalog, null, 2),
            },
          ],
        };
      }

      // Handle cms://dataset/{id} pattern
      if (uri.startsWith("cms://dataset/")) {
        const datasetId = uri.replace("cms://dataset/", "");
        const dataset = await this.getDatasetById(datasetId);
        return {
          contents: [
            {
              uri,
              mimeType: "application/json",
              text: JSON.stringify(dataset, null, 2),
            },
          ],
        };
      }

      // Handle cms://csv/{id} pattern
      if (uri.startsWith("cms://csv/")) {
        const datasetId = uri.replace("cms://csv/", "");
        const csvLink = await this.getCsvLink(datasetId);
        return {
          contents: [
            {
              uri,
              mimeType: "text/plain",
              text: csvLink,
            },
          ],
        };
      }

      throw new McpError(
        ErrorCode.InvalidRequest,
        `Unknown resource URI: ${uri}`
      );
    });
  }

  /**
   * Setup tool handlers
   */
  private setupToolHandlers(): void {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: "cms_search_datasets",
            description:
              "Search CMS datasets by keyword, theme, or title. Returns a list of matching datasets with their IDs, titles, descriptions, and available formats.",
            inputSchema: {
              type: "object",
              properties: {
                query: {
                  type: "string",
                  description: "Search term to find in dataset titles, descriptions, or keywords",
                },
                theme: {
                  type: "string",
                  description: "Filter by theme (e.g., 'Medicare', 'Medicaid', 'Hospital')",
                },
                limit: {
                  type: "number",
                  description: "Maximum number of results to return (default: 10)",
                  default: 10,
                },
              },
              required: [],
            },
          },
          {
            name: "cms_get_dataset",
            description:
              "Get detailed information about a specific CMS dataset by its ID. Returns metadata, API endpoints, CSV download URLs, and usage information.",
            inputSchema: {
              type: "object",
              properties: {
                dataset_id: {
                  type: "string",
                  description: "The unique identifier (UUID) of the dataset",
                },
              },
              required: ["dataset_id"],
            },
          },
          {
            name: "cms_query_dataset",
            description:
              "Query a CMS dataset with filters, sorting, and pagination. Returns up to 5000 rows per request. For larger datasets, use csv_link and load into Athena.",
            inputSchema: {
              type: "object",
              properties: {
                dataset_id: {
                  type: "string",
                  description: "The unique identifier (UUID) of the dataset",
                },
                filter: {
                  type: "string",
                  description: "Filter expression (e.g., '[field]=value' or '[field]=value1,value2')",
                },
                columns: {
                  type: "string",
                  description: "Comma-separated list of columns to return",
                },
                sort: {
                  type: "string",
                  description: "Column name to sort by (prefix with - for descending)",
                },
                offset: {
                  type: "number",
                  description: "Number of rows to skip (for pagination)",
                  default: 0,
                },
                size: {
                  type: "number",
                  description: "Number of rows to return (max 5000, default 100)",
                  default: 100,
                },
              },
              required: ["dataset_id"],
            },
          },
          {
            name: "cms_get_dataset_stats",
            description:
              "Get statistics about a CMS dataset including total row count and column information. Useful for understanding dataset size before querying.",
            inputSchema: {
              type: "object",
              properties: {
                dataset_id: {
                  type: "string",
                  description: "The unique identifier (UUID) of the dataset",
                },
              },
              required: ["dataset_id"],
            },
          },
          {
            name: "cms_get_csv_link",
            description:
              "Get the direct CSV download URL for a dataset. Use this to download large datasets and create Athena EXTERNAL TABLEs for complex analysis.",
            inputSchema: {
              type: "object",
              properties: {
                dataset_id: {
                  type: "string",
                  description: "The unique identifier (UUID) of the dataset",
                },
              },
              required: ["dataset_id"],
            },
          },
        ],
      };
    });

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case "cms_search_datasets":
            return await this.handleSearchDatasets(args);
          case "cms_get_dataset":
            return await this.handleGetDataset(args);
          case "cms_query_dataset":
            return await this.handleQueryDataset(args);
          case "cms_get_dataset_stats":
            return await this.handleGetDatasetStats(args);
          case "cms_get_csv_link":
            return await this.handleGetCsvLink(args);
          default:
            throw new McpError(
              ErrorCode.MethodNotFound,
              `Unknown tool: ${name}`
            );
        }
      } catch (error) {
        if (error instanceof McpError) {
          throw error;
        }
        throw new McpError(
          ErrorCode.InternalError,
          `Error executing ${name}: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    });
  }

  /**
   * Load and cache the CMS dataset catalog
   */
  private async loadCatalog(): Promise<void> {
    const now = Date.now();

    // Return cached catalog if still valid
    if (this.catalog && (now - this.catalogLoadTime) < this.CATALOG_CACHE_MS) {
      return;
    }

    try {
      const response = await axios.get(CMS_CATALOG_URL, {
        timeout: 30000,
      });
      this.catalog = response.data;
      this.catalogLoadTime = now;
    } catch (error) {
      throw new McpError(
        ErrorCode.InternalError,
        `Failed to load CMS catalog: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Extract UUID from CMS identifier (which may be a URL or just a UUID)
   */
  private extractDatasetId(identifier: string): string {
    // If it's already a UUID, return it
    const uuidRegex = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
    const match = identifier.match(uuidRegex);
    return match ? match[0] : identifier;
  }

  /**
   * Calculate relevance score for a dataset based on query matches
   */
  private calculateRelevance(dataset: CMSDataset, queryWords: string[]): number {
    let score = 0;
    const title = dataset.title?.toLowerCase() || "";
    const description = dataset.description?.toLowerCase() || "";
    const keywords = (dataset.keyword || []).map(k => k.toLowerCase());

    for (const word of queryWords) {
      // Title matches are worth most (3 points)
      if (title.includes(word)) {
        score += 3;
        // Exact title match gets bonus
        if (title === word) score += 2;
      }

      // Keyword matches are worth 2 points
      if (keywords.some(k => k.includes(word))) {
        score += 2;
      }

      // Description matches are worth 1 point
      if (description.includes(word)) {
        score += 1;
      }
    }

    return score;
  }

  /**
   * Search datasets by query, theme, or both
   * Now supports multi-word queries (searches for ANY word, not exact phrase)
   * Results are ranked by relevance
   */
  private async handleSearchDatasets(args: any): Promise<any> {
    await this.loadCatalog();

    if (!this.catalog) {
      throw new McpError(ErrorCode.InternalError, "Catalog not loaded");
    }

    const query = args.query?.toLowerCase() || "";
    const theme = args.theme?.toLowerCase() || "";
    const limit = args.limit || 10;

    // Split query into words for multi-word search
    const queryWords = query ? query.split(/\s+/).filter((w: string) => w.length > 0) : [];

    let results = this.catalog.dataset
      .map((dataset) => {
        // Filter by theme if specified
        if (theme) {
          const datasetThemes = (dataset.theme || []).map((t) => t.toLowerCase());
          if (!datasetThemes.some((t) => t.includes(theme))) {
            return null;
          }
        }

        // Filter by query if specified (now searches for ANY word)
        if (queryWords.length > 0) {
          const title = dataset.title?.toLowerCase() || "";
          const description = dataset.description?.toLowerCase() || "";
          const keywords = (dataset.keyword || []).map(k => k.toLowerCase());

          // Check if ANY query word matches
          const hasMatch = queryWords.some((word: string) => {
            return (
              title.includes(word) ||
              description.includes(word) ||
              keywords.some((k: string) => k.includes(word))
            );
          });

          if (!hasMatch) {
            return null;
          }

          // Calculate relevance score
          const relevance = this.calculateRelevance(dataset, queryWords);
          return { dataset, relevance };
        }

        // No query, return with neutral relevance
        return { dataset, relevance: 0 };
      })
      .filter((item): item is { dataset: CMSDataset; relevance: number } => item !== null);

    // Sort by relevance (highest first)
    results.sort((a, b) => b.relevance - a.relevance);

    // Limit results
    results = results.slice(0, limit);

    // Format results with both UUID and full URL
    const formatted = results.map(({ dataset, relevance }) => {
      const uuid = this.extractDatasetId(dataset.identifier);
      return {
        uuid: uuid,
        id: dataset.identifier,
        title: dataset.title,
        description: dataset.description,
        themes: dataset.theme || [],
        keywords: dataset.keyword || [],
        formats: dataset.distribution
          .filter((d) => d.format || d.mediaType)
          .map((d) => d.format || d.mediaType),
        landingPage: dataset.landingPage,
        modified: dataset.modified,
        relevance_score: queryWords.length > 0 ? relevance : undefined,
      };
    });

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              count: formatted.length,
              total_available: this.catalog.dataset.length,
              datasets: formatted,
            },
            null,
            2
          ),
        },
      ],
    };
  }

  /**
   * Get detailed dataset information by ID
   */
  private async handleGetDataset(args: any): Promise<any> {
    const datasetId = args.dataset_id;
    if (!datasetId) {
      throw new McpError(ErrorCode.InvalidParams, "dataset_id is required");
    }

    const dataset = await this.getDatasetById(datasetId);
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(dataset, null, 2),
        },
      ],
    };
  }

  /**
   * Get dataset by ID from catalog
   */
  private async getDatasetById(datasetId: string): Promise<any> {
    await this.loadCatalog();

    if (!this.catalog) {
      throw new McpError(ErrorCode.InternalError, "Catalog not loaded");
    }

    // Extract UUID from input (handles both UUID and full URL formats)
    const inputUuid = this.extractDatasetId(datasetId);

    // Find dataset by comparing extracted UUIDs
    const dataset = this.catalog.dataset.find(
      (d) => this.extractDatasetId(d.identifier) === inputUuid
    );

    if (!dataset) {
      throw new McpError(
        ErrorCode.InvalidParams,
        `Dataset not found: ${datasetId}`
      );
    }

    // Extract API endpoint and CSV link
    const apiDist = dataset.distribution.find(
      (d) => d["@type"] === "dcat:Distribution" && d.accessURL
    );
    const csvDist = dataset.distribution.find(
      (d) => d.mediaType === "text/csv" || d.format === "CSV"
    );

    return {
      id: dataset.identifier,
      title: dataset.title,
      description: dataset.description,
      themes: dataset.theme || [],
      keywords: dataset.keyword || [],
      publisher: dataset.publisher?.name,
      issued: dataset.issued,
      modified: dataset.modified,
      landingPage: dataset.landingPage,
      apiEndpoint: apiDist?.accessURL,
      csvDownloadUrl: csvDist?.downloadURL,
      distributions: dataset.distribution.map((d) => ({
        type: d["@type"],
        format: d.format || d.mediaType,
        url: d.downloadURL || d.accessURL,
      })),
    };
  }

  /**
   * Query dataset with filters and pagination
   */
  private async handleQueryDataset(args: any): Promise<any> {
    const datasetId = args.dataset_id;
    if (!datasetId) {
      throw new McpError(ErrorCode.InvalidParams, "dataset_id is required");
    }

    // Extract UUID to ensure clean format for API call
    const uuid = this.extractDatasetId(datasetId);

    // Build query parameters
    const params: any = {
      offset: args.offset || 0,
      size: Math.min(args.size || 100, 5000), // Max 5000 rows
    };

    // Parse filter format: [field]=value -> filter[field]=value
    if (args.filter) {
      const filterMatch = args.filter.match(/^\[([^\]]+)\]=(.+)$/);
      if (filterMatch) {
        // Convert [field]=value to filter[field]=value param format
        params[`filter[${filterMatch[1]}]`] = filterMatch[2];
      } else {
        // If filter doesn't match expected format, pass as-is
        // This allows for future API filter format changes
        params.filter = args.filter;
      }
    }
    if (args.columns) {
      params.columns = args.columns;
    }
    if (args.sort) {
      params.sort = args.sort;
    }

    try {
      const response = await axios.get(
        `${CMS_BASE_URL}/dataset/${uuid}/data`,
        {
          params,
          timeout: 60000,
        }
      );

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                dataset_id: datasetId,
                offset: params.offset,
                size: params.size,
                count: response.data.length,
                data: response.data,
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new McpError(
          ErrorCode.InternalError,
          `CMS API error (${error.response.status}): ${
            error.response.data?.message || error.message
          }`
        );
      }
      throw error;
    }
  }

  /**
   * Get dataset statistics
   */
  private async handleGetDatasetStats(args: any): Promise<any> {
    const datasetId = args.dataset_id;
    if (!datasetId) {
      throw new McpError(ErrorCode.InvalidParams, "dataset_id is required");
    }

    try {
      // Extract UUID to ensure clean format for API call
      const uuid = this.extractDatasetId(datasetId);

      // Call the stats endpoint to get row counts
      const statsResponse = await axios.get(
        `${CMS_BASE_URL}/dataset/${uuid}/data/stats`,
        {
          timeout: 30000,
        }
      );

      // Get a small sample to extract column names and types
      const dataResponse = await axios.get(
        `${CMS_BASE_URL}/dataset/${uuid}/data`,
        {
          params: { size: 1 },
          timeout: 30000,
        }
      );

      const stats = statsResponse.data;
      const sampleData = dataResponse.data;

      // Extract column names from the sample data
      const columns =
        sampleData && sampleData.length > 0
          ? Object.keys(sampleData[0]).map((name) => ({
              name,
              type: typeof sampleData[0][name],
            }))
          : [];

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                dataset_id: datasetId,
                total_rows: stats.total_rows || stats.found_rows || 0,
                columns: columns,
                note: "Column types are inferred from sample data. For large datasets (>5000 rows), consider using cms_get_csv_link for full data access.",
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new McpError(
          ErrorCode.InternalError,
          `CMS API error (${error.response.status}): ${
            error.response.data?.message || error.message
          }`
        );
      }
      throw error;
    }
  }

  /**
   * Get CSV download link for a dataset
   */
  private async handleGetCsvLink(args: any): Promise<any> {
    const datasetId = args.dataset_id;
    if (!datasetId) {
      throw new McpError(ErrorCode.InvalidParams, "dataset_id is required");
    }

    const csvLink = await this.getCsvLink(datasetId);

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              dataset_id: datasetId,
              csv_url: csvLink,
              usage: "Download this CSV and upload to S3, then create an Athena EXTERNAL TABLE for analysis",
            },
            null,
            2
          ),
        },
      ],
    };
  }

  /**
   * Get CSV link from dataset
   */
  private async getCsvLink(datasetId: string): Promise<string> {
    const dataset = await this.getDatasetById(datasetId);

    if (!dataset.csvDownloadUrl) {
      throw new McpError(
        ErrorCode.InvalidParams,
        `No CSV download available for dataset: ${datasetId}`
      );
    }

    return dataset.csvDownloadUrl;
  }

  /**
   * Start the server
   */
  async run(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error("CMS Data.gov MCP server running on stdio");
  }
}

// Start the server
const server = new CMSDataGovServer();
server.run().catch((error) => {
  console.error("Fatal error running server:", error);
  process.exit(1);
});
