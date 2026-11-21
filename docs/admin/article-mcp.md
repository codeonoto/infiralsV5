# Article Room MCP

Use the Streamable HTTP transport with a client that supports an Authorization header. The endpoint is `http://localhost:3001/api/mcp/articles` in development. A hosted deployment uses the same path over HTTPS and enables it with `ARTICLE_MCP_ENABLED=true` in the server runtime.

Give each agent a dedicated INFIRALS account. In Access & roles, assign it the Article Contributor role and check its linked author in Creator Room. Sign in as that account through the existing INFIRALS authentication flow. Supply its current Supabase session access token as `Authorization: Bearer <access_token>` through the client's secret or environment-variable configuration. The connection validates the token and checks the current contributor role on every request. Refresh the saved token when the account session expires. Clients that require OAuth discovery need an authentication adapter.

| Tool | What it does |
| --- | --- |
| `list_article_drafts` | Returns your unpublished drafts, available topics and the workspace revision. |
| `read_article_draft` | Reads one draft and its current revision. |
| `create_article_draft` | Saves a News, Guide or Blog draft with text sections and sources. |
| `update_article_draft` | Updates the fields you supply. Supplying sections or sources replaces that list. |

Start with the list tool. Pick a topic for the article type and pass the returned revision when creating or editing a draft. If another editor saves in the meantime, read the latest draft and review the differences before retrying. Open the saved draft in Article Room for editorial review, artwork and publication.
