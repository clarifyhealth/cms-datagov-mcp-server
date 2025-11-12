# CMS Data.gov MCP Server - Usage Examples

Real-world healthcare workflows and examples for using the CMS Data.gov MCP server.

## Example 1: TEAM Episode Data Analysis

### Scenario
You need to find and analyze TEAM (Transforming Episode Accountability Model) episode data for competitive analysis.

### Workflow

**Step 1: Search for TEAM datasets**
```
Search CMS datasets for "TEAM"
```

Claude uses `cms_search_datasets` and returns:
- Dataset IDs
- Dataset titles
- Descriptions
- Available formats

**Step 2: Get detailed information**
```
Get details for dataset [the UUID from step 1]
```

Claude uses `cms_get_dataset` and returns:
- API endpoint
- CSV download URL
- Column information
- Last updated date

**Step 3: Quick validation query**
```
Query dataset [UUID] where organization_ccn=100007, return 10 rows
```

Claude uses `cms_query_dataset` to verify data quality.

**Step 4: Get CSV for Athena**
```
Get CSV link for dataset [UUID]
```

Claude uses `cms_get_csv_link` and returns download URL.

**Step 5: Load into Athena**
```sql
CREATE EXTERNAL TABLE cms_team_episodes (
  organization_ccn STRING,
  organization_name STRING,
  episode_count INT,
  -- ... other columns
)
ROW FORMAT DELIMITED
FIELDS TERMINATED BY ','
STORED AS TEXTFILE
LOCATION 's3://your-bucket/cms-team-data/'
TBLPROPERTIES ('skip.header.line.count'='1');

-- Now run complex analysis
SELECT
  organization_name,
  SUM(episode_count) as total_episodes
FROM cms_team_episodes
WHERE state = 'CA'
GROUP BY organization_name
ORDER BY total_episodes DESC
LIMIT 20;
```

## Example 2: Provider Enrollment Lookup

### Scenario
Verify if a specific provider (NPI) is enrolled in Medicare.

### Workflow

**Step 1: Find provider enrollment dataset**
```
Search CMS datasets for "provider enrollment"
```

**Step 2: Query for specific NPI**
```
Query dataset [UUID] where NPI=1234567890, return 1 row
```

Returns provider details:
- Provider name
- Enrollment status
- Specialty
- Address
- Enrollment date

**Step 3: Get all providers in a state**
```
Query dataset [UUID] where state=CA, return 1000 rows
```

Returns California providers for competitive mapping.

## Example 3: Hospital Quality Metrics

### Scenario
Compare hospital quality metrics for competitor analysis.

### Workflow

**Step 1: Find quality datasets**
```
Search CMS datasets for "hospital quality"
```

**Step 2: Get specific hospital data**
```
Query dataset [UUID] where facility_id=100007, return 50 rows
```

Returns quality scores for:
- Readmission rates
- Mortality rates
- Patient satisfaction
- Safety indicators

**Step 3: Compare multiple hospitals**
```
Query dataset [UUID] where facility_id=100007,100015,100023, return 200 rows
```

Returns metrics for competitive set analysis.

## Example 4: Medicare Advantage Enrollment

### Scenario
Track Medicare Advantage enrollment trends by county.

### Workflow

**Step 1: Search for MA enrollment data**
```
Search CMS datasets for "Medicare Advantage enrollment"
```

**Step 2: Get county-level data**
```
Query dataset [UUID] where state=CA and county=Los Angeles, return 100 rows
```

**Step 3: Download for trend analysis**
```
Get CSV link for dataset [UUID]
```

Load into Athena for time-series analysis:
```sql
SELECT
  year,
  month,
  SUM(enrollment) as total_enrollment
FROM cms_ma_enrollment
WHERE state = 'CA' AND county = 'Los Angeles'
GROUP BY year, month
ORDER BY year, month;
```

## Example 5: Nursing Home Quality Data

### Scenario
Evaluate nursing home quality for LEJR post-acute care analysis.

### Workflow

**Step 1: Find nursing home datasets**
```
Search CMS datasets with theme "Nursing Home"
```

**Step 2: Get quality ratings**
```
Query dataset [UUID] where state=CA, sort=-overall_rating, return 100 rows
```

Returns top-rated facilities in California.

**Step 3: Filter by location**
```
Query dataset [UUID] where zip_code=90210, return 20 rows
```

Returns facilities near specific location for referral network analysis.

## Example 6: Drug Pricing Data

### Scenario
Analyze prescription drug pricing for cost management.

### Workflow

**Step 1: Search for drug pricing**
```
Search CMS datasets for "drug pricing" or "Part D"
```

**Step 2: Query specific drug**
```
Query dataset [UUID] where drug_name contains "atorvastatin", return 50 rows
```

**Step 3: Compare across plans**
```
Query dataset [UUID] where drug_name contains "atorvastatin", sort=cost, return 100 rows
```

Returns pricing variations across Medicare Part D plans.

## Example 7: Physician Fee Schedule

### Scenario
Research payment rates for specific procedures.

### Workflow

**Step 1: Find fee schedule data**
```
Search CMS datasets for "physician fee schedule"
```

**Step 2: Look up CPT code**
```
Query dataset [UUID] where HCPCS_Code=27447, return 50 rows
```

Returns payment rates for knee replacement (CPT 27447).

**Step 3: Compare geographic variations**
```
Query dataset [UUID] where HCPCS_Code=27447, columns=HCPCS_Code,locality,amount, return 200 rows
```

Shows regional payment differences.

## Example 8: ACO Performance Data

### Scenario
Analyze Accountable Care Organization performance metrics.

### Workflow

**Step 1: Find ACO datasets**
```
Search CMS datasets for "ACO performance"
```

**Step 2: Get specific ACO data**
```
Query dataset [UUID] where ACO_NAME contains "Memorial", return 20 rows
```

**Step 3: Download for detailed analysis**
```
Get CSV link for dataset [UUID]
```

Load into Athena for quality measure analysis.

## Best Practices

### When to Use Each Tool

**cms_search_datasets:**
- Starting a new analysis
- Exploring available data
- Finding dataset IDs
- Discovering related datasets

**cms_get_dataset:**
- Understanding dataset structure
- Finding API endpoints
- Checking last update date
- Getting CSV links

**cms_query_dataset:**
- Quick lookups (< 1000 rows)
- Data validation
- Testing filters
- Small analytical queries

**cms_get_dataset_stats:**
- Understanding dataset size
- Getting column names
- Checking data availability
- Planning queries

**cms_get_csv_link:**
- Large datasets (> 5000 rows)
- Complex analysis in Athena
- Time-series analysis
- Joining with internal data

### Query Optimization

**Use specific filters:**
```
✓ Query dataset [UUID] where organization_ccn=100007
✗ Query dataset [UUID] and filter later
```

**Select only needed columns:**
```
✓ Query dataset [UUID] columns=name,ccn,state
✗ Query dataset [UUID] (returns all columns)
```

**Limit row counts:**
```
✓ Query dataset [UUID] size=100
✗ Query dataset [UUID] size=5000 (slower)
```

### Integration with LEJR Analysis

**1. Discovery Phase**
Use MCP to find relevant CMS datasets:
- Provider enrollment
- Quality metrics
- Episode data
- Post-acute facilities

**2. Validation Phase**
Use MCP queries to verify:
- Data freshness
- Coverage completeness
- Key metrics availability

**3. Analysis Phase**
Download CSVs and load into Athena:
- Create EXTERNAL TABLEs
- Join with internal Clarify data
- Run complex SQL queries
- Build dashboards

**4. Update Phase**
Monitor datasets for updates:
- Check modified dates
- Re-download when updated
- Refresh Athena tables

## Common Patterns

### Pattern 1: Competitive Provider Analysis
```
1. Search for "provider enrollment"
2. Query for competitors' NPIs
3. Get their specialties and locations
4. Download CSV for market mapping
```

### Pattern 2: Quality Benchmarking
```
1. Search for "hospital quality"
2. Query for target facilities
3. Compare metrics across facilities
4. Download for trend analysis
```

### Pattern 3: Cost Analysis
```
1. Search for "payment" or "reimbursement"
2. Query for specific procedures
3. Compare geographic variations
4. Download for modeling
```

### Pattern 4: Network Development
```
1. Search for "provider" or "facility"
2. Query by geography
3. Filter by quality metrics
4. Download for network planning
```

## Error Handling

### Dataset Not Found
```
If: "Dataset not found: [UUID]"
Then: Verify UUID from search results (may have changed)
```

### Query Too Large
```
If: Timeout or too many rows
Then: Use csv_get_link and download instead
```

### Invalid Filter
```
If: "Invalid filter syntax"
Then: Use format [field]=value or [field]=value1,value2
```

## Tips for Success

1. **Start with search** - Always search first to get current dataset IDs
2. **Test queries small** - Use size=10 to validate filters before getting full results
3. **Use CSV for large data** - Anything over 1000 rows, consider CSV download
4. **Check dates** - Use cms_get_dataset to verify last update
5. **Save dataset IDs** - Keep a list of frequently-used dataset UUIDs
6. **Monitor changes** - CMS updates datasets regularly

## Next Steps

Try these workflows:
1. Search for datasets you currently use
2. Compare MCP queries vs manual downloads
3. Set up Athena tables for large datasets
4. Document your team's most-used datasets
5. Create templates for common analyses

## Questions?

See README.md for complete API reference and TESTING_CHECKLIST.md for verification steps.
