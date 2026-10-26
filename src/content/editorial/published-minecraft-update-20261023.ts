import "server-only";
import type { ContentRecord } from "@/lib/content/schema";
export const minecraftUpdatePublishedRecord: ContentRecord = {
  "id": "N-MC-SNAPSHOT-20261023",
  "revision": 1,
  "kind": "news",
  "format": "story",
  "topic": "minecraft",
  "slug": "minecraft-26-4-snapshot-5",
  "canonicalPath": "/news/minecraft/minecraft-26-4-snapshot-5",
  "language": "en",
  "audience": "beginner",
  "region": "Global",
  "title": "Minecraft’s next drop: Java Snapshot 5 and Bedrock Preview compared",
  "summary": "Packed Ice Bricks arrive in both testing branches. See the Java advancement, Bedrock changes and the backup steps to take before opening a world.",
  "body": [
    {
      "type": "paragraph",
      "text": [
        {
          "text": "Minecraft's next game drop is still in testing. Mojang published `Java 26.4 Snapshot 5` and `Bedrock Preview 26.70.21` on `20 October 2026`, bringing Packed Ice Bricks to both branches. The shared feature makes these updates worth covering together, while their edition-specific changes need separate treatment."
        }
      ]
    },
    {
      "type": "heading",
      "id": "ice-bricks",
      "title": "The shared addition: Packed Ice Bricks",
      "level": 2
    },
    {
      "type": "paragraph",
      "text": [
        {
          "text": "The new building set expands packed ice into a brick family. Java includes slabs, stairs, walls and a chiseled variant, with Stonecutter support. For builders, that gives an ice structure more shapes than a wall of full cubes."
        }
      ]
    },
    {
      "type": "image",
      "mediaId": "minecraft-scene"
    },
    {
      "type": "paragraph",
      "text": [
        {
          "text": "The Bedrock changelog also introduces the brick set and notes that naming, inventory placement and waterlogged behaviour are still being finalised. A testing build is useful for trying a design, but it is too early to treat every detail as the final stable specification."
        }
      ]
    },
    {
      "type": "heading",
      "id": "java",
      "title": "Java Snapshot 5: an advancement and a technical boundary",
      "level": 2
    },
    {
      "type": "paragraph",
      "text": [
        {
          "text": "The new advancement is named What Goes Around Comes Around. Its task is to kill a Frostbite with an Ice Ball; Frostbite is the mob involved, not the advancement's name."
        }
      ]
    },
    {
      "type": "paragraph",
      "text": [
        {
          "text": "Mojang also changes data and resource pack versions and the login protocol. Server owners should check compatibility rather than assuming a stable server, plugins and a snapshot client belong in the same setup."
        }
      ]
    },
    {
      "type": "paragraph",
      "text": [
        {
          "text": "If you only want to see the new blocks, a separate test world is enough. Keep experiments away from the world your friends rely on, and use the version-specific server instructions if you decide to test multiplayer."
        }
      ]
    },
    {
      "type": "heading",
      "id": "bedrock",
      "title": "Bedrock Preview: more than a matching block list",
      "level": 2
    },
    {
      "type": "paragraph",
      "text": [
        {
          "text": "The Bedrock build adds its own adjustments, including Ice Ball damage behaviour, crevasses in Ice Caves and mob changes. Its notes also describe ambient sounds around ice. Java and Bedrock share the upcoming drop, but one changelog should not be used as a substitute for the other."
        }
      ]
    },
    {
      "type": "image",
      "mediaId": "bedrock"
    },
    {
      "type": "paragraph",
      "text": [
        {
          "text": "Minecraft on phones uses Bedrock rather than Java. Preview or beta access still depends on your device and programme availability; a Java snapshot download is not a mobile update. Follow the platform-specific route linked from Mojang's Preview notes."
        }
      ]
    },
    {
      "type": "heading",
      "id": "safe-testing",
      "title": "Back up before testing",
      "level": 2
    },
    {
      "type": "paragraph",
      "text": [
        {
          "text": "Mojang warns that testing versions can corrupt worlds. Make a backup before opening a world in either branch, and keep the backup separate from the copy you experiment on."
        }
      ]
    },
    {
      "type": "list",
      "ordered": false,
      "items": [
        "Check which edition and test version you are launching.",
        "Back up the world, then work in a new world or a disposable copy.",
        "Keep stable play and experimental testing separate; record the version when reporting a bug."
      ]
    },
    {
      "type": "callout",
      "title": "For an existing SMP",
      "text": "Do not update the community's only world just to inspect a new block. Keep the stable server available while you test a copy."
    },
    {
      "type": "heading",
      "id": "release-status",
      "title": "What this means for the stable release",
      "level": 2
    },
    {
      "type": "paragraph",
      "text": [
        {
          "text": "These are snapshot and preview builds. The two changelogs reviewed here do not establish a stable release date, and this article does not announce the drop as available to every player."
        }
      ]
    },
    {
      "type": "paragraph",
      "text": [
        {
          "text": "Builders can already explore the direction of the new set. Server owners and players protecting a long-running world have a different priority: follow the release notes, check compatibility and wait for the appropriate stable build before moving their main world."
        }
      ]
    }
  ],
  "contributors": [
    {
      "name": "Rupesh Ankushwad (Rupesh Plays)",
      "role": "writer",
      "profile": null,
      "consent": true,
      "identityRef": "Owner explicitly supplied Rupesh attribution and authorized publication."
    }
  ],
  "state": "published",
  "createdAt": "2026-10-23T15:40:23.456Z",
  "reviewedAt": "2026-10-23T15:40:23.456Z",
  "approvedAt": "2026-10-23T15:40:23.456Z",
  "publishedAt": "2026-10-23T15:40:23.456Z",
  "updatedAt": null,
  "approval": {
    "revision": 1,
    "fingerprint": "d7bc27b010607bd63fac35bd49bf3c4178eca063f94d0044b96395d7ad9e1fff",
    "actor": "owner",
    "role": "owner",
    "at": "2026-10-23T15:40:23.456Z",
    "reference": "Owner requested missing editions and MW4 update live in this chat."
  },
  "release": {
    "revision": 1,
    "fingerprint": "d7bc27b010607bd63fac35bd49bf3c4178eca063f94d0044b96395d7ad9e1fff",
    "actor": "owner",
    "at": "2026-10-23T15:40:23.456Z",
    "reference": "Explicit deployment request.",
    "originalPublishedAt": "2026-10-23T15:40:23.456Z"
  },
  "sources": [
    {
      "id": "java",
      "title": "Minecraft 26.4 Snapshot 5",
      "url": "https://www.minecraft.net/en-us/article/minecraft-26-4-snapshot-5",
      "publisher": "Mojang Studios",
      "publishedAt": null,
      "accessedAt": "2026-10-23T15:40:23.456Z",
      "primary": true,
      "supports": [
        "The article’s attributed game announcements and update details"
      ],
      "verificationNotes": "Official sources rechecked; community video is identified separately as commentary."
    },
    {
      "id": "bedrock",
      "title": "Minecraft Preview 26.70.21",
      "url": "https://www.minecraft.net/en-us/article/minecraft-preview-26-70-21",
      "publisher": "Mojang Studios",
      "publishedAt": null,
      "accessedAt": "2026-10-23T15:40:23.456Z",
      "primary": true,
      "supports": [
        "The article’s attributed game announcements and update details"
      ],
      "verificationNotes": "Official sources rechecked; community video is identified separately as commentary."
    }
  ],
  "media": [
    {
      "id": "minecraft-hero",
      "src": "/assets/news/rupesh-minecraft-26-4-snapshot-5/minecraft-hero.webp",
      "mobileSrc": null,
      "alt": "Official Minecraft Snapshot 5 artwork showing an icy brick shelter.",
      "caption": "",
      "credit": "Official artwork © Mojang Studios / Microsoft. Used to illustrate reporting.",
      "width": 1170,
      "height": 500,
      "rights": "Credited official game reference or owner-commissioned editorial artwork.",
      "permissionRef": "Owner supplied sources and approved publication of commissioned artwork.",
      "decorative": false,
      "capturedAt": null,
      "redacted": true,
      "evidenceId": null
    },
    {
      "id": "minecraft-scene",
      "src": "/assets/news/rupesh-minecraft-26-4-snapshot-5/minecraft-scene.webp",
      "mobileSrc": null,
      "alt": "Rupesh carves an ice staircase while SBlock supports it and Aruhi stands beside SBlock with a grass block.",
      "caption": "",
      "credit": "INFIRALS · AI-assisted editorial illustration",
      "width": 1400,
      "height": 788,
      "rights": "Credited official game reference or owner-commissioned editorial artwork.",
      "permissionRef": "Owner supplied sources and approved publication of commissioned artwork.",
      "decorative": false,
      "capturedAt": null,
      "redacted": true,
      "evidenceId": null
    },
    {
      "id": "bedrock",
      "src": "/assets/news/rupesh-minecraft-26-4-snapshot-5/minecraft-bedrock.webp",
      "mobileSrc": null,
      "alt": "Official Bedrock Preview artwork showing packed ice brick construction.",
      "caption": "",
      "credit": "Official artwork © Mojang Studios / Microsoft. Used to illustrate reporting.",
      "width": 1170,
      "height": 500,
      "rights": "Credited official game reference or owner-commissioned editorial artwork.",
      "permissionRef": "Owner supplied sources and approved publication of commissioned artwork.",
      "decorative": false,
      "capturedAt": null,
      "redacted": true,
      "evidenceId": null
    }
  ],
  "heroId": "minecraft-hero",
  "relatedIds": [
    "N-GAME-VALORANT-RATING-20261023",
    "N-GAME-PBZ-20261022"
  ],
  "community": null,
  "evidence": {
    "status": "documentation-only",
    "disclosure": "AI-assisted reporting from the linked announcements. INFIRALS has not tested these builds. Generated illustrations and posters are editorial artwork, not gameplay captures.",
    "testedVersions": [],
    "lastVerifiedAt": "2026-10-23T15:40:23.456Z",
    "reviewTrigger": "Review subsequent official updates.",
    "claims": []
  },
  "guide": null,
  "news": {
    "event": "Minecraft’s next drop: Java Snapshot 5 and Bedrock Preview compared",
    "region": "Global",
    "eventStart": null,
    "eventEnd": null,
    "timezone": "Asia/Kolkata",
    "status": "Java Snapshot / Bedrock Preview · testing builds",
    "factsAsOf": "2026-10-23T15:40:23.456Z",
    "uncertainty": "Neither reviewed changelog confirms a stable-release date. Back up worlds before testing.",
    "period": null,
    "results": []
  },
  "corrections": [],
  "revisionHistory": [],
  "checks": {
    "claimsSupported": true,
    "attributionComplete": true,
    "mediaCleared": true,
    "assistanceDisclosureApproved": true
  },
  "withdrawal": null,
  "pendingRevision": null,
  "privateNotes": "Owner explicitly requested all missing Rupesh editions and MW4 update be made live.",
  "coverageDate": "2026-10-20"
};
