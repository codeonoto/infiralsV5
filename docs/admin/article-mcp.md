# Article Room MCP

Use the Streamable HTTP transport with a client that supports an Authorization header. The endpoint is `http://localhost:3001/api/mcp/articles` in development. A hosted deployment uses the same path over HTTPS and enables it with `ARTICLE_MCP_ENABLED=true` in the server runtime.

## Connect as an owner

Sign in to INFIRALS as an owner and open Creator Room → MCP connection. Create and copy the token. In Antigravity, set the remote server URL to `https://infirals.in/api/mcp/articles` and supply `Authorization: Bearer <token>` in the local server configuration. Enable the server and refresh the tool list. Keep the token in local configuration outside the repository.

The owner token allows draft work and choosing the author of a new draft. It applies to the owner's unpublished drafts and expires after 30 days. Creator Room can replace or revoke it. Apply `20261122110000_article_mcp_owner_tokens.sql` before rolling out owner access.

## Connect as a contributor

In Access & roles, assign the account the Article Contributor role and check its linked author in Creator Room. Sign in as that account and provide its current Supabase session access token as `Authorization: Bearer <access_token>` in the client. Refresh the saved token when the session expires. The byline uses the contributor's linked author. Clients that require OAuth discovery need an authentication adapter.

## Draft tools

| Tool | What it does |
| --- | --- |
| `list_article_drafts` | Returns your unpublished drafts, available topics and the workspace revision. |
| `read_article_draft` | Reads one draft and its current revision. |
| `list_article_authors` | Searches the saved Creator Room authors for an owner connection. |
| `create_article_draft` | Saves a News, Guide or Blog draft with text sections and sources. |
| `update_article_draft` | Updates the draft details. Supplying sections or sources replaces that list. |
| `update_article_block` | Appends or replaces one block in a section. It uses the same block formats as Article Room, including text, galleries, tables and code. |
| `list_article_media` | Searches the media library available to the signed-in contributor. |
| `set_article_image` | Sets the cover or adds a photo to a section, with alt text, caption and credit. |

Start with the list tool. Pick a topic for the article type and pass the returned revision when creating or editing a draft. On an owner connection, call `list_article_authors` and pass the selected `authorId` to `create_article_draft`. Subsequent edits keep that byline. Use the revision returned by each save for your next edit. If another editor saves in the meantime, read the latest draft and review the differences before retrying.

To edit copy in a section that already contains images, call `read_article_draft` and pass the section and text block IDs to `update_article_block`. For example, the replacement block can be `{"type":"text","text":"Revised paragraph."}`. The other blocks in the section stay in place.

To use a library image, pass `{"type":"library","src":"<src returned by list_article_media>"}` as the `image` argument to `set_article_image`. To upload a new PNG, JPEG, WebP or AVIF, pass `{"type":"upload","name":"cover.png","base64":"<file bytes as base64>"}`. The file limit is 4 MiB. Supply a section ID to add an inline photo, or leave it out to set the cover. Uploaded images are stored as WebP. Open the saved draft in Article Room to review and publish it.
