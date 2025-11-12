# 🐛 Bug Report: `cms_get_dataset_stats` Tool Failure

**Severity:** MEDIUM (Supporting functionality broken)  
**Version:** 1.0.1  
**Status:** REGRESSION (worked in v1.0.0)  
**Reported:** 2025-11-04

---

## Issue Summary

The `cms_get_dataset_stats` tool returns "Tool execution failed" with no error details when attempting to retrieve dataset statistics (row counts, column information) for valid datasets.

---

## Steps to Reproduce

1. Search for a dataset with API access:
   ```
   Tool: cms_search_datasets
   Parameters: { query: "joint replacement", limit: 10 }
   Result: Returns dataset with uuid "62e490c0-9503-4b5f-9518-8e82fe20ccb6"
   ```

2. Verify dataset has API format:
   ```
   formats: ["API", "text/csv", "API"]
   ```

3. Request dataset statistics using the UUID:
   ```
   Tool: cms_get_dataset_stats
   Parameters: { dataset_id: "62e490c0-9503-4b5f-9518-8e82fe20ccb6" }
   ```

4. **Result:** `Tool execution failed`

---

## Expected Behavior

Should return dataset statistics including row count and column information:

```json
{
  "dataset_id": "62e490c0-9503-4b5f-9518-8e82fe20ccb6",
  "total_rows": 437,
  "columns": [
    {
      "name": "msa_id",
      "type": "string"
    },
    {
      "name": "msa_name", 
      "type": "string"
    },
    {
      "name": "state_abbr",
      "type": "string"
    },
    {
      "name": "county_name",
      "type": "string"
    }
  ],
  "last_updated": "2021-01-04"
}
```

---

## Actual Behavior

Returns only: `Tool execution failed`

**No additional information provided:**
- No error message
- No stack trace
- No indication of what failed
- Silent failure

---

## Test Dataset Details

| Property | Value |
|----------|-------|
| **Dataset ID (UUID)** | `62e490c0-9503-4b5f-9518-8e82fe20ccb6` |
| **Dataset Title** | Comprehensive Care for Joint Replacement Model: Metropolitan Statistical Areas |
| **Landing Page** | http://data.cms.gov/cms-innovation-center-programs/disease-episode-based-payment-models/comprehensive-care-for-joint-replacement-model-metropolitan-statistical-areas |
| **Last Modified** | 2021-01-04 |
| **Available Formats** | API, text/csv, API |
| **Has API Access** | ✅ Yes (confirmed in search results) |

---

## Environment

- **MCP Server Version:** cms-datagov v1.0.1
- **Client:** Claude Desktop
- **Regression:** Worked in v1.0.0

---

## Additional Context

### What Works ✅
- `cms_search_datasets` - Successfully finds the dataset
- `cms_query_dataset` - Successfully queries data from the same dataset using same UUID
- Dataset is valid and accessible via CMS API

### What Fails ❌
- `cms_get_dataset_stats` - Tool execution failed
- `cms_get_csv_link` - Tool execution failed (separate bug report)

### Key Observation
The `cms_query_dataset` tool works fine with the exact same dataset_id, hitting the same base API endpoint (`/dataset/{id}/data`). The stats endpoint should be similar (`/dataset/{id}/data/stats`).

This suggests the issue is with:
- How the stats endpoint URL is constructed
- How the dataset_id is processed for the stats endpoint
- Or the stats endpoint requires different formatting

---

## Possible Root Causes

### Hypothesis 1: API URL Construction Issue
The tool may not be building the stats endpoint URL correctly with the new UUID format.

**Expected URL format:**
```
https://data.cms.gov/data-api/v1/dataset/62e490c0-9503-4b5f-9518-8e82fe20ccb6/data/stats
```

**Code to check:**
```typescript
// In getDatasetStats() method:
const response = await this.axiosInstance.get(
  `/dataset/${args.dataset_id}/data/stats`
);
```

**Potential issues:**
- The dataset_id may need preprocessing before use in URL
- The axiosInstance baseURL may not be set correctly
- The path concatenation may be malformed

### Hypothesis 2: UUID Needs Extraction/Processing
Unlike `cms_query_dataset` which works, this tool may be missing a preprocessing step:

```typescript
// Query tool (works):
const response = await this.axiosInstance.get(
  `/dataset/${args.dataset_id}/data`,  // Works directly
  { params }
);

// Stats tool (fails):
const response = await this.axiosInstance.get(
  `/dataset/${args.dataset_id}/data/stats`  // Fails - why?
);
```

The stats tool may need to extract/validate the UUID first, but isn't doing so.

### Hypothesis 3: CMS API Endpoint Behavior Difference
The stats endpoint may:
- Require authentication (unlikely, but possible)
- Have different rate limiting
- Return different error codes
- Not be available for all datasets

---

## Code Location to Investigate

**File:** `src/index.ts`  
**Method:** `getDatasetStats()` (approximately line 400-450)

**Critical sections to review:**

1. **API request construction:**
   ```typescript
   private async getDatasetStats(args: GetDatasetStatsArgs) {
     try {
       const response = await this.axiosInstance.get(
         `/dataset/${args.dataset_id}/data/stats`
       );
       
       return {
         content: [
           {
             type: 'text',
             text: JSON.stringify(response.data, null, 2),
           },
         ],
       };
     } catch (error) {
       return this.handleError(error);
     }
   }
   ```

2. **Base URL configuration:**
   ```typescript
   this.axiosInstance = axios.create({
     baseURL: CMS_API_BASE_URL,  // Should be 'https://data.cms.gov/data-api/v1'
     timeout: 30000,
   });
   ```

3. **Error handling:**
   ```typescript
   private handleError(error: unknown) {
     // Check if this is logging the actual error
     // or just returning generic failure
   }
   ```

---

## Debug Recommendations

### Add Detailed Logging
```typescript
private async getDatasetStats(args: GetDatasetStatsArgs) {
  try {
    console.error('[DEBUG] getDatasetStats called with:', args.dataset_id);
    
    const url = `/dataset/${args.dataset_id}/data/stats`;
    console.error('[DEBUG] Requesting URL:', url);
    console.error('[DEBUG] Full URL:', this.axiosInstance.defaults.baseURL + url);
    
    const response = await this.axiosInstance.get(url);
    
    console.error('[DEBUG] Response status:', response.status);
    console.error('[DEBUG] Response data keys:', Object.keys(response.data));
    
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response.data, null, 2),
        },
      ],
    };
  } catch (error) {
    console.error('[DEBUG] Error in getDatasetStats:', error);
    if (axios.isAxiosError(error)) {
      console.error('[DEBUG] Axios error status:', error.response?.status);
      console.error('[DEBUG] Axios error data:', error.response?.data);
      console.error('[DEBUG] Request URL:', error.config?.url);
    }
    return this.handleError(error);
  }
}
```

### Test Direct API Call
Using curl or browser to verify the endpoint works:

```bash
# Test the stats endpoint directly
curl "https://data.cms.gov/data-api/v1/dataset/62e490c0-9503-4b5f-9518-8e82fe20ccb6/data/stats"

# Compare with data endpoint (which works)
curl "https://data.cms.gov/data-api/v1/dataset/62e490c0-9503-4b5f-9518-8e82fe20ccb6/data?size=1"
```

### Compare with Working Query Tool
Check what `cms_query_dataset` does differently:

```typescript
// Query tool (working):
private async queryDataset(args: QueryDatasetArgs) {
  try {
    const params: any = {
      size: Math.min(args.size || 1000, 5000),
      offset: args.offset || 0,
    };
    
    const response = await this.axiosInstance.get(
      `/dataset/${args.dataset_id}/data`,  // Same pattern as stats
      { params }
    );
    
    return { /* ... */ };
  } catch (error) {
    return this.handleError(error);
  }
}

// Stats tool (failing):
private async getDatasetStats(args: GetDatasetStatsArgs) {
  try {
    const response = await this.axiosInstance.get(
      `/dataset/${args.dataset_id}/data/stats`  // Why does this fail?
    );
    
    return { /* ... */ };
  } catch (error) {
    return this.handleError(error);
  }
}
```

**What's different?**
- Query tool passes params object
- Stats tool doesn't pass params
- Is that causing the issue?

---

## Workaround

**Limited workaround available:**

Instead of stats, users can:
```typescript
cms_query_dataset({ 
  dataset_id: "62e490c0-9503-4b5f-9518-8e82fe20ccb6",
  size: 1 
})
```

This will:
- ✅ Verify dataset has data
- ✅ Show sample row with column names
- ❌ NOT provide total row count
- ❌ NOT provide column data types
- ❌ NOT provide comprehensive schema info

**Workaround limitations:**
- Can't determine if dataset is very large before querying
- Can't see all column names if dataset has many columns
- Can't plan query strategy without knowing row count
- Reduces efficiency of data exploration workflow

---

## Impact Assessment

### Severity: MEDIUM

**Why this matters:**

1. **Reduces Efficiency**
   - Users can't check dataset size before querying
   - May waste time querying empty datasets
   - Can't determine if CSV download is necessary (>5000 rows)

2. **Limits Data Exploration**
   - Can't preview schema without fetching data
   - Can't see all column names easily
   - Can't plan query strategy effectively

3. **Has Workaround**
   - Can use query tool with size=1 as substitute
   - Not blocking, just inconvenient
   - Less critical than CSV link failure

4. **Affects Planning**
   - Can't estimate Athena table size
   - Can't determine optimal query approach
   - Reduces confidence before large downloads

---

## Test Cases for Fix Verification

### Test Case 1: UUID Input
```typescript
Input: cms_get_dataset_stats({ 
  dataset_id: "62e490c0-9503-4b5f-9518-8e82fe20ccb6" 
})

Expected: Success with stats
{
  "total_rows": 437,
  "columns": [...]
}
```

### Test Case 2: Full URL Input (Backward Compatibility)
```typescript
Input: cms_get_dataset_stats({ 
  dataset_id: "http://data.cms.gov/data-api/v1/dataset/62e490c0-9503-4b5f-9518-8e82fe20ccb6/data-viewer" 
})

Expected: Success with stats
```

### Test Case 3: Dataset Without API Access
```typescript
Input: cms_get_dataset_stats({ 
  dataset_id: "[zip-only-dataset-id]" 
})

Expected: Clear error message
{
  "error": "Dataset does not support API access",
  "dataset_id": "...",
  "available_formats": ["application/zip"]
}
```

### Test Case 4: Invalid Dataset ID
```typescript
Input: cms_get_dataset_stats({ 
  dataset_id: "invalid-uuid-12345" 
})

Expected: Clear error message
{
  "error": "Dataset not found or stats not available"
}
```

### Test Case 5: Large Dataset
```typescript
Input: cms_get_dataset_stats({ 
  dataset_id: "[very-large-dataset-id]" 
})

Expected: Success with large row count
{
  "total_rows": 5000000,
  "note": "Consider using CSV download for datasets this large"
}
```

---

## Regression Test

After fix, verify that v1.0.0 functionality still works:

```typescript
// These should all still work:
cms_search_datasets({ query: "Medicare" })
cms_query_dataset({ dataset_id: "...", size: 10 })
cms_get_dataset({ dataset_id: "..." })
```

---

## Fix Priority

**Priority: P1 (Important, Not Critical)**

**Recommended timeline:** Fix in v1.0.2

**Rationale:**
- Reduces user efficiency but not blocking
- Has reasonable workaround (query with size=1)
- Should be fixed but less urgent than CSV link
- May share root cause with CSV link issue (fix together)

---

## Related Issues

- **Bug Report #1:** `cms_get_csv_link` tool failure (may share root cause)
- Both tools failing suggests common UUID handling issue
- Consider fixing both in same patch (v1.0.2)

---

## Comparison with Query Tool

### Why Query Works But Stats Doesn't

Both tools hit similar CMS API endpoints:

**Query Endpoint (works):**
```
GET /dataset/{id}/data?size=10&offset=0
Response: Array of data rows
```

**Stats Endpoint (fails):**
```
GET /dataset/{id}/data/stats
Response: { total_rows: X, columns: [...] }
```

**Key differences:**
1. Stats endpoint has no query parameters
2. Stats endpoint returns different JSON structure
3. Both should work with same dataset_id format

**This suggests the issue is NOT with dataset_id processing** (since query works), but rather something specific to the stats endpoint:
- URL construction problem
- Different error handling needed
- CMS API stats endpoint behavior

---

## Additional Investigation Needed

### Check CMS API Documentation
Verify the correct stats endpoint format:
- Is `/data/stats` the correct path?
- Or should it be `/data-viewer/stats`?
- Does it require specific headers?

### Test Multiple Datasets
Try stats on different dataset types:
- Small datasets (< 1000 rows)
- Large datasets (> 100,000 rows)
- Different data formats (CSV, API only, ZIP)

Determine if:
- Stats works for some datasets but not others
- There's a pattern to which datasets fail
- All datasets fail uniformly

---

## Suggested Fix Approach

1. **Add comprehensive error logging** (see Debug Recommendations)
2. **Test direct API call** with curl to verify endpoint works
3. **Compare with query tool** code to find differences
4. **Check URL construction** - ensure proper formatting
5. **Improve error messages** - return actual CMS API errors to user
6. **Add retry logic** if it's a transient API issue
7. **Update tests** to catch this regression in future

---

## Documentation Impact

If this tool remains broken, must update:

- **README.md:** Remove or mark stats tool as unavailable
- **EXAMPLES.md:** Remove stats examples or note workaround
- **TESTING_CHECKLIST.md:** Add note about stats tool status
- **CHANGELOG.md:** Document known issue in v1.0.1

**Better to fix than document as broken!**

---

## Contact

For questions about this bug report:
- Review with development team
- Test with Claude Code session
- Check Claude Desktop logs for additional errors
- Verify CMS API endpoint behavior independently
