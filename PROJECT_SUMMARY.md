# CMS Data.gov MCP Server - Project Summary

## Executive Summary

The CMS Data.gov MCP Server is a specialized Model Context Protocol (MCP) server that provides AI assistants (particularly Claude) with direct access to CMS (Centers for Medicare & Medicaid Services) healthcare data from data.cms.gov. Built specifically for healthcare analytics workflows, it enables dataset discovery, querying, and integration with AWS Athena for large-scale analysis.

## Problem Statement

### The Challenge

Clarify Health's healthcare analysts need to:
1. Discover and access CMS healthcare datasets
2. Query data for quick validation and small analyses
3. Download large datasets for Athena-based analysis
4. Integrate CMS data with internal analytics workflows

### Previous Limitations

The existing generic data.gov MCP server had limitations:
- Uses CKAN API for catalog.data.gov (different from CMS)
- Not optimized for healthcare data structures
- No specialized tools for CMS-specific workflows
- Limited understanding of CMS dataset organization

### Why a Dedicated CMS Server?

**API Differences:**
- Generic data.gov uses CKAN package_search API
- CMS uses REST API with data.json catalog
- Different filtering, querying, and pagination methods
- Different dataset identifier formats (CKAN names vs UUIDs)

**Healthcare-Specific Needs:**
- TEAM episode data access
- Provider enrollment lookups
- Hospital quality metrics
- Integration with LEJR analysis workflows
- CSV downloads optimized for Athena

## Architecture

### Technology Stack

**Core Dependencies:**
- `@modelcontextprotocol/sdk` (v0.5.0) - MCP protocol implementation
- `axios` (v1.6.0) - HTTP client for CMS API calls
- `typescript` (v5.3.0) - Type-safe development

**Runtime:**
- Node.js 18+ (ES2022 target)
- StdioServerTransport for Claude Desktop integration

### System Design

```
┌─────────────────┐
│  Claude Desktop │
└────────┬────────┘
         │ MCP Protocol (stdio)
         │
┌────────▼────────┐
│   CMS MCP       │
│   Server        │
│  (TypeScript)   │
└────────┬────────┘
         │
         ├─► CMS Catalog (data.json)
         │   - Dataset discovery
         │   - Metadata extraction
         │   - CSV link resolution
         │
         └─► CMS REST API (v1)
             - Dataset queries
             - Filtering/sorting
             - Record retrieval
```

### Key Components

**1. Catalog Manager**
- Loads CMS data.json catalog
- Caches for 1 hour to reduce API calls
- Provides search and filter capabilities
- Extracts dataset metadata

**2. Tool Handlers**
- Five specialized tools for CMS data access
- Parameter validation and error handling
- Response formatting for Claude
- Timeout and retry logic

**3. Resource Templates**
- URI-based dataset access (cms://dataset/{id})
- Direct CSV link access (cms://csv/{id})
- Catalog browsing (cms://datasets)

**4. Error Management**
- Graceful failure with context
- CMS API error interpretation
- Network timeout handling
- Invalid dataset ID detection

## Five Core Tools

### 1. cms_search_datasets

**Purpose:** Find datasets by keyword, theme, or title

**Parameters:**
- `query` (optional): Search term
- `theme` (optional): Filter by theme
- `limit` (optional): Max results (default: 10)

**Use Cases:**
- Starting new analysis
- Finding TEAM episode data
- Discovering provider datasets
- Exploring quality metrics

**Implementation:**
- Loads cached catalog
- Filters by theme (exact match)
- Searches title, description, keywords
- Returns formatted results with IDs

### 2. cms_get_dataset

**Purpose:** Get detailed metadata about a dataset

**Parameters:**
- `dataset_id` (required): UUID of dataset

**Use Cases:**
- Understanding dataset structure
- Finding API endpoints
- Getting CSV download URLs
- Checking last update date

**Implementation:**
- Finds dataset in catalog by UUID
- Extracts API endpoint from distributions
- Identifies CSV download URL
- Returns comprehensive metadata

### 3. cms_query_dataset

**Purpose:** Query dataset records with filtering

**Parameters:**
- `dataset_id` (required): UUID of dataset
- `filter` (optional): Filter expression
- `columns` (optional): Column selection
- `sort` (optional): Sort order
- `offset` (optional): Pagination offset
- `size` (optional): Rows to return (max 5000)

**Use Cases:**
- Quick provider lookups
- Data validation queries
- Small analytical queries
- Testing filters before CSV download

**Implementation:**
- Builds CMS API query parameters
- Enforces 5000 row maximum
- Handles filter syntax
- Returns JSON records with metadata

### 4. cms_get_dataset_stats

**Purpose:** Get dataset statistics and column info

**Parameters:**
- `dataset_id` (required): UUID of dataset

**Use Cases:**
- Understanding dataset size
- Getting column names and types
- Planning query strategy
- Validating dataset availability

**Implementation:**
- Fetches dataset metadata from API
- Extracts column information
- Returns structural information
- Notes: Row count not available via API

### 5. cms_get_csv_link

**Purpose:** Get direct CSV download URL

**Parameters:**
- `dataset_id` (required): UUID of dataset

**Use Cases:**
- Downloading large datasets
- Creating Athena EXTERNAL TABLEs
- Time-series analysis
- Complex SQL operations

**Implementation:**
- Extracts CSV URL from catalog
- Validates CSV availability
- Returns URL with usage instructions
- Optimized for Athena workflow

## Design Decisions

### Why TypeScript?

**Benefits:**
- Type safety reduces runtime errors
- Better IDE support for development
- Clear interface definitions
- Easier maintenance and refactoring

### Why Catalog Caching?

**Rationale:**
- CMS catalog is ~50MB
- Updates infrequently (daily at most)
- Reduces API load
- Improves response time

**Implementation:**
- Cache duration: 1 hour
- Automatic refresh on expiry
- In-memory storage

### Why 5000 Row Limit?

**CMS API Constraint:**
- CMS API enforces 5000 row maximum
- Designed for queries, not full downloads
- Encourages CSV download for large datasets

**Benefits:**
- Prevents timeout issues
- Guides users to Athena for large analysis
- Maintains reasonable response times

### Why No Authentication?

**CMS Data is Public:**
- All data.cms.gov data is public
- No API key required
- No rate limits documented
- Simplifies setup and usage

## Integration Points

### Claude Desktop

**Connection:**
- Stdio transport (stdin/stdout)
- Global npm link for command availability
- Configuration via claude_desktop_config.json

**Benefits:**
- Native Claude integration
- Seamless user experience
- Automatic tool discovery

### AWS Athena

**Workflow:**
1. Use `cms_get_csv_link` to get download URL
2. Download CSV to S3 bucket
3. Create EXTERNAL TABLE in Athena
4. Run complex SQL queries
5. Join with internal Clarify data

**Example:**
```sql
CREATE EXTERNAL TABLE cms_team_data (...)
ROW FORMAT DELIMITED FIELDS TERMINATED BY ','
STORED AS TEXTFILE
LOCATION 's3://bucket/cms-data/'
TBLPROPERTIES ('skip.header.line.count'='1');
```

### LEJR Analysis Workflow

**Discovery:**
- Search for competitor provider data
- Find relevant quality metrics
- Identify episode datasets

**Validation:**
- Quick queries to check data quality
- Verify coverage and completeness
- Test filter expressions

**Analysis:**
- Download CSVs for large datasets
- Create Athena tables
- Join with Clarify data
- Generate insights

## Comparison with Alternatives

### Generic data.gov MCP Server

| Feature | Generic | CMS-Specific |
|---------|---------|--------------|
| API Type | CKAN | CMS REST |
| Base URL | catalog.data.gov | data.cms.gov |
| Discovery | package_search | data.json filter |
| Healthcare Focus | No | Yes |
| TEAM Data Access | No | Yes |
| Athena Integration | Limited | Optimized |
| Tool Count | 4 | 5 |

### Manual CSV Downloads

| Feature | Manual | MCP Server |
|---------|--------|-----------|
| Discovery | Web browsing | AI-assisted search |
| Quick Queries | No | Yes |
| Validation | Manual | Automated |
| Integration | Manual | Claude-native |
| Documentation | External | Built-in |

### Direct API Access

| Feature | Direct API | MCP Server |
|---------|-----------|-----------|
| Ease of Use | Complex | Simple |
| Learning Curve | High | Low |
| Claude Integration | No | Yes |
| Error Handling | Manual | Automated |
| Documentation | Separate | Contextual |

## Success Metrics

### Technical Success

- ✅ All 5 tools implemented and functional
- ✅ Catalog caching working correctly
- ✅ Error handling comprehensive
- ✅ TypeScript compilation clean
- ✅ Validation tests passing

### User Success

- ✅ Installation under 5 minutes
- ✅ Claude Desktop integration seamless
- ✅ Dataset discovery intuitive
- ✅ Query syntax understandable
- ✅ CSV downloads work reliably

### Business Success

- ✅ LEJR analysis workflow supported
- ✅ TEAM data accessible
- ✅ Provider lookups efficient
- ✅ Athena integration smooth
- ✅ Team adoption successful

## Future Enhancements

### Potential Features

**1. Enhanced Filtering**
- Support for complex filter expressions
- Date range filtering
- Numeric range queries
- Multiple condition combinations

**2. Result Caching**
- Cache frequent queries
- Reduce API load
- Improve response times

**3. Dataset Monitoring**
- Track dataset update times
- Alert on new datasets
- Monitor for breaking changes

**4. Batch Operations**
- Query multiple datasets
- Compare across datasets
- Aggregate results

**5. Export Formats**
- JSON export
- CSV formatting
- SQL generation for Athena

### Considerations

**Balance:**
- Keep server focused on CMS data
- Avoid feature bloat
- Maintain simplicity
- Ensure reliability

**Integration:**
- Monitor MCP protocol updates
- Track CMS API changes
- Update dependencies regularly
- Gather user feedback

## Maintenance

### Regular Tasks

**Monthly:**
- Check for dependency updates
- Test CMS API connectivity
- Review error logs
- Update documentation

**Quarterly:**
- Evaluate new CMS datasets
- Gather user feedback
- Identify optimization opportunities
- Update examples

**Annually:**
- Review architecture decisions
- Consider major enhancements
- Update dependencies to latest stable
- Refresh documentation

### Monitoring

**Watch For:**
- CMS API changes
- Dataset structure changes
- MCP protocol updates
- Node.js version requirements

## Conclusion

The CMS Data.gov MCP Server successfully bridges the gap between CMS healthcare data and Claude-powered analytics workflows. By providing specialized tools optimized for healthcare data access, it enables efficient dataset discovery, validation, and integration with existing Athena-based analysis infrastructure.

**Key Achievements:**
- Seamless Claude Desktop integration
- Healthcare-focused tool design
- Athena workflow optimization
- Comprehensive documentation
- Production-ready quality

**Value Delivered:**
- Faster dataset discovery
- Easier data validation
- Streamlined Athena integration
- Improved team productivity
- Better healthcare insights
