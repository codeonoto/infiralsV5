# Deployment storage inspection

Read-only inspection of Vercel team `onotos-projects`, project `infirals-v5`, on 21 October 2026.

| Dashboard metric | Used | Included |
| --- | --- | --- |
| Deployment Storage | 8.13 GB | 10 GB |
| Functions Storage | 6.23 GB | 10 GB |
| Fast Origin Transfer | 1.32 GB | 10 GB |
| Fast Data Transfer | 3.10 GB | 100 GB |

The deployments API returned 68 retained deployments: 65 READY, two BLOCKED and one ERROR. The oldest returned deployment was created on 10 October 2026. The team default retention settings show 30 days for all four deployment categories. Existing project settings may override the team default.

The storage metric covers retained build output and function bundles. Keeping many builds increases storage even when visitor traffic is low. It is separate from uploaded member media and from bandwidth. The new profile poster renders its final PNG in the browser and does not upload it to Vercel Blob or a server filesystem.

Reducing retention or deleting reviewed obsolete deployments can free storage. Preserve the current production deployment and a known rollback release. No deployments were deleted and no retention policy was changed during this inspection. Another successful deployment can increase these values; these are the measurements before the poster release.

Sources: [Deployment Storage](https://vercel.com/docs/deployment-storage), [Hobby retention policy change](https://vercel.com/changelog/hobby-projects-now-retain-fewer-deployments-to-free-up-storage).
