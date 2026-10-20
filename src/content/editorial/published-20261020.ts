import "server-only";
import type { ContentRecord } from "@/lib/content/schema";

// Frozen first-publication editions. A change requires a new approval and release fingerprint.
export const publishedRecords: ContentRecord[] = [
  {
    "id": "G-MC-01",
    "topic": "minecraft",
    "slug": "java-smp-server-setup",
    "canonicalPath": "/guides/minecraft/java-smp-server-setup",
    "revision": 3,
    "kind": "guide",
    "format": "how-to",
    "language": "en",
    "audience": "beginner",
    "region": "India-first; global readers welcome",
    "title": "Set up your first Java SMP server",
    "summary": "Prepare a private Paper server, check a local connection, and plan a backup you can restore before inviting friends.",
    "body": [
      {
        "type": "paragraph",
        "text": [
          {
            "text": "Start with one computer and a local connection. That keeps router settings and hosting decisions out of your first troubleshooting session. Paper runs a Java Edition server with plugin support. This walkthrough uses Paper; it does not compare hosts or promise a particular player count."
          }
        ]
      },
      {
        "type": "step",
        "id": "choose-version",
        "title": "1. Match the server, Java and client",
        "text": "Open Paper's getting-started page and choose a release your client and any planned plugins support. Its current table pairs Paper 26.1+ with Java 25 and 1.20–1.21.11 with Java 21. Write down the exact Minecraft release and Paper build you download. These are documentation requirements; no Paper build has been started during preparation."
      },
      {
        "type": "code",
        "language": "powershell",
        "text": "java -version",
        "caption": "Read the runtime version before downloading a matching server. This command does not install Java."
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "If Java is missing or the version is wrong, stop and arrange an appropriate installation with the machine owner. Leave memory for the operating system and game client. The memory value in the example below is an editable example, not a measured capacity recommendation."
          }
        ]
      },
      {
        "type": "step",
        "id": "dedicated-folder",
        "title": "2. Keep the server in its own folder",
        "text": "Download only from Paper's official download link. Create a new folder such as C:\\MinecraftLab\\first-smp and place the JAR there. Enable visible file extensions so a filename ending in .jar is clear. Keep this folder separate from personal worlds, downloads and an existing server. Record the filename and download provenance."
      },
      {
        "type": "code",
        "language": "powershell",
        "text": "Set-Location 'C:\\MinecraftLab\\first-smp'\njava -Xmx2G -jar '.\\paper.jar' --nogui",
        "caption": "Example only: replace paper.jar with the exact filename and adjust the memory limit for your machine."
      },
      {
        "type": "step",
        "id": "eula-and-first-start",
        "title": "3. Read the EULA before proceeding",
        "text": "The first run may stop and create an eula.txt file. Read Minecraft's linked EULA yourself. Only an authorized operator who agrees should set eula=true. Prepare the loopback settings in the next step before starting again. Do not treat a copied startup script as consent. Wait for startup to finish; if it fails, keep the first relevant error and check the Java/server pairing before retrying."
      },
      {
        "type": "step",
        "id": "local-properties",
        "title": "4. Start with a loopback-only configuration",
        "text": "Keep the server stopped while editing server.properties; create that file in the test folder if it is absent. For this same-computer check, use the settings below before the first accepted startup. server-ip=127.0.0.1 limits the listener to the local computer; a friend on another computer cannot join this configuration. Keep online-mode enabled. A whitelist limits access; it does not replace account authentication."
      },
      {
        "type": "code",
        "language": "properties",
        "text": "server-ip=127.0.0.1\nserver-port=25565\nonline-mode=true\nwhite-list=true\nenforce-whitelist=true\nenable-rcon=false\nenable-query=false",
        "caption": "Local-test properties. Preserve unrelated generated settings. Do not copy this over a live server's file."
      },
      {
        "type": "step",
        "id": "join-and-access",
        "title": "5. Add yourself and check a local join",
        "text": "Restart the server. In the server console, enter whitelist add followed by your exact Java username, then whitelist list. Launch the matching Java client, choose Multiplayer and Direct Connection, and enter 127.0.0.1:25565. Confirm you can move, place a recognizable block and leave. Give operator rights only when an administrative task needs them. A ready log alone does not prove a successful join or whitelist denial."
      },
      {
        "type": "code",
        "language": "text",
        "text": "whitelist add YOUR_JAVA_NAME\nwhitelist list\nstop",
        "caption": "Console examples; replace the username. Commands typed in the server console have no leading slash."
      },
      {
        "type": "step",
        "id": "backup-and-restore",
        "title": "6. Stop, copy and restore on a separate test folder",
        "text": "Type stop and wait for the Java process to exit. Copy the entire server directory to a separate backup location, keeping worlds, properties and plugin files together. Label it with the exact server version. Restore by copying that backup into another empty directory; never overwrite the only working copy. Keep the restored test bound to loopback and run only one copy on port 25565. Join the restored world and check your block and inventory. That final check is still pending during preparation."
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "Before sharing access, decide who will maintain the server and backups. A remote-host setup needs its own access, firewall and restore checks. This guide stops at local validation; no public port forwarding, tunnel or hosting change is required here."
          }
        ]
      },
      {
        "type": "step",
        "id": "startup-and-join-problems",
        "title": "7. Diagnose one failure at a time",
        "text": "If Java reports an unsupported class version, compare java -version with Paper's release table. If the JAR cannot be opened, check the current directory and actual filename. If the port is in use, stop only the server process you recognize or choose a different local test port. For a join failure, check client version, listener address, startup completion and whitelist spelling in that order. Keep authentication enabled while investigating account errors."
      },
      {
        "type": "list",
        "ordered": false,
        "items": [
          "Connection refused: confirm the process is still running and the client port matches server.properties.",
          "You are not whitelisted: check the exact Java account name, not a Bedrock gamertag.",
          "Backup looks complete but restore fails: preserve both directories and inspect the restored startup log. File-copy success alone cannot establish world integrity."
        ]
      },
      {
        "type": "step",
        "id": "next-server-change",
        "title": "8. Make the next change on a copy",
        "text": "Once local joining and restore both work, use the related Paper plugin guide for one controlled change. Keep a record of what changed and the last working backup. Delay plugins and remote access until the baseline checks pass."
      }
    ],
    "contributors": [
      {
        "name": "Deepanshu Sahu (SBlock)",
        "role": "writer",
        "profile": null,
        "consent": true,
        "identityRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md#bylines-and-permissions"
      }
    ],
    "state": "published",
    "createdAt": "2026-10-19T11:33:40Z",
    "reviewedAt": "2026-10-20T09:31:37.008Z",
    "approvedAt": "2026-10-20T09:31:37.008Z",
    "publishedAt": "2026-10-20T09:31:37.008Z",
    "updatedAt": null,
    "approval": {
      "revision": 3,
      "fingerprint": "32bce324d8817cbadc4b679ef1452ecd81bca74f59e931c9a67565bd8cb99165",
      "actor": "INFIRALS owner",
      "role": "owner",
      "at": "2026-10-20T09:31:37.008Z",
      "reference": "docs/content/RELEASE-AUTHORIZATION-20261020.md"
    },
    "release": {
      "revision": 3,
      "fingerprint": "32bce324d8817cbadc4b679ef1452ecd81bca74f59e931c9a67565bd8cb99165",
      "actor": "INFIRALS owner",
      "at": "2026-10-20T09:31:37.008Z",
      "reference": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
      "originalPublishedAt": "2026-10-20T09:31:37.008Z"
    },
    "sources": [
      {
        "id": "paper-start",
        "title": "Getting started",
        "url": "https://docs.papermc.io/paper/getting-started/",
        "publisher": "PaperMC",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "choose-version",
          "dedicated-folder"
        ],
        "verificationNotes": "Read 19 October 2026; page shows update 18 September 2026. 26.1+ / Java 25 and 1.20–1.21.11 / Java 21 are documented pairs, not tested versions."
      },
      {
        "id": "properties",
        "title": "server.properties",
        "url": "https://docs.papermc.io/paper/reference/server-properties/",
        "publisher": "PaperMC",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "local-properties",
          "join-and-access"
        ],
        "verificationNotes": "Read directly during C3. Publication/update date not established; recheck before release."
      },
      {
        "id": "backups",
        "title": "Updating",
        "url": "https://docs.papermc.io/paper/updating/",
        "publisher": "PaperMC",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "backup-and-restore"
        ],
        "verificationNotes": "Backup coverage: worlds, server configuration, plugin configuration/JARs. Page shows update 7 October 2025. Whole-directory restore procedure is editorial advice, pending real-world test."
      },
      {
        "id": "minecraft-server",
        "title": "Minecraft server download",
        "url": "https://www.minecraft.net/en-us/download/server",
        "publisher": "Mojang / Microsoft",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "eula-and-first-start"
        ],
        "verificationNotes": "Read directly during C3. Publication/update date not established; recheck before release."
      },
      {
        "id": "eula",
        "title": "Minecraft EULA",
        "url": "https://www.minecraft.net/en-us/eula",
        "publisher": "Mojang / Microsoft",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "eula-and-first-start"
        ],
        "verificationNotes": "Read for the operator-consent boundary only. No legal interpretation or EULA acceptance performed."
      }
    ],
    "media": [
      {
        "id": "cover-g-mc-01",
        "src": "/assets/content/articles/cover-g-mc-01.webp",
        "mobileSrc": null,
        "alt": "Illustration of SBLOCK thinking beside racks in a Minecraft-style data center.",
        "caption": "",
        "credit": "INFIRALS · AI-assisted illustration",
        "width": 1920,
        "height": 720,
        "rights": "Owner-authorized generated illustration. Supplied reference publication permission confirmed by the owner on 20 October 2026.",
        "permissionRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
        "decorative": false,
        "capturedAt": null,
        "redacted": true,
        "evidenceId": null
      },
      {
        "id": "illustration-g-mc-01-team-v2",
        "src": "/assets/content/articles/illustration-g-mc-01-team-v2.webp",
        "mobileSrc": null,
        "alt": "SBlock opens a Minecraft grass block to reveal a server while Aruhi and BEASTwyy share a green key.",
        "caption": "",
        "credit": "INFIRALS · AI-assisted illustration",
        "width": 1200,
        "height": 675,
        "rights": "Owner-authorized generated illustration. Supplied reference publication permission confirmed by the owner on 20 October 2026.",
        "permissionRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
        "decorative": false,
        "capturedAt": null,
        "redacted": true,
        "evidenceId": null
      }
    ],
    "heroId": "cover-g-mc-01",
    "relatedIds": [
      "G-MC-02"
    ],
    "community": null,
    "evidence": {
      "status": "documentation-only",
      "disclosure": "AI-assisted guide prepared for INFIRALS. Documentation-based guide. No Paper startup, Minecraft client join, whitelist-denial or world-restore test has been performed. A separate synthetic file-copy check cannot prove a Minecraft backup. Exact server/client versions and owner evidence are pending.",
      "testedVersions": [],
      "lastVerifiedAt": null,
      "reviewTrigger": "Before release, after software/policy changes, or when owner evidence arrives",
      "claims": []
    },
    "guide": {
      "prerequisites": [
        "A computer you control, a separate empty server folder, and space for a second copy.",
        "A licensed Minecraft Java Edition client for the join check; Bedrock needs a separate setup.",
        "A Java runtime matched to the chosen Paper release, and the server operator's agreement to Minecraft's EULA."
      ],
      "outcome": "Prepare a private Paper server, check a local connection, and plan a backup you can restore before inviting friends.",
      "troubleshooting": "Use the symptom checks above. Record the exact version and first relevant error before changing another setting."
    },
    "news": null,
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
    "privateNotes": "First public edition authorized by owner on 20 October 2026. Pre-publication revisions are retained separately in the draft archive. Assigned byline publication and supplied trophy-reference permission explicitly confirmed. No unperformed hands-on workflow test or named human review is claimed. BMSD article edition date is 18 October; online publication ledger uses the actual release-preparation date. Official source refresh attempts are recorded in the release report."
  },
  {
    "id": "G-MC-02",
    "topic": "minecraft",
    "slug": "paper-plugin-installation-troubleshooting",
    "canonicalPath": "/guides/minecraft/paper-plugin-installation-troubleshooting",
    "revision": 3,
    "kind": "guide",
    "format": "how-to",
    "language": "en",
    "audience": "beginner",
    "region": "India-first; global readers welcome",
    "title": "Install and troubleshoot Paper plugins safely",
    "summary": "Choose a compatible plugin, make one controlled installation, and keep a way back to the last working server.",
    "body": [
      {
        "type": "paragraph",
        "text": [
          {
            "text": "A plugin changes what a Paper server can do. A Fabric or Forge mod is a different kind of download and will not become a Paper plugin when placed in the plugins folder. Decide the one feature you need before collecting JAR files. Each extra plugin adds another component to maintain."
          }
        ]
      },
      {
        "type": "step",
        "id": "choose-plugin",
        "title": "1. Check the maintainer and release",
        "text": "Use the maintainer's own project links and read the release's supported platform, Minecraft versions, Java requirements and dependencies. Paper warns that plugins can access the host machine. A familiar download directory cannot guarantee safety. Keep the release URL and filename with your notes; avoid reuploads and cracked paid plugins."
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "LuckPerms is the documentation example here because its maintainer publishes installation instructions. It manages permissions; it is not a prerequisite for every SMP. Select the Bukkit/Paper build for Paper, not a proxy or mod-loader build. The exact compatible release during preparation remains pending. Do not interpret the example as a tested compatibility recommendation."
          }
        ]
      },
      {
        "type": "step",
        "id": "baseline-backup",
        "title": "2. Preserve the working baseline",
        "text": "Record a clean startup and the local player action you can already perform. Stop the server and wait for exit. Copy the whole folder into a separate backup before adding anything. Label the backup with server and plugin versions. Use another test directory for the changed copy so rollback does not depend on remembering individual settings."
      },
      {
        "type": "step",
        "id": "install-one",
        "title": "3. Install one plugin and restart",
        "text": "With the test server stopped, put the intended plugin JAR directly inside its plugins folder. Extract a distribution archive only as the maintainer instructs. Keep a single version of that plugin. Restart and watch the initial loading messages. In the console, enter plugins and check whether the plugin is enabled. Do not use a hot reload as a substitute for this restart."
      },
      {
        "type": "code",
        "language": "text",
        "text": "plugins\nstop",
        "caption": "Paper console commands. Run plugins after startup; stop exits before the next file change."
      },
      {
        "type": "step",
        "id": "verify-action",
        "title": "4. Verify the feature with an ordinary player",
        "text": "A load message is only the first check. Pick one action from the installed release's usage documentation and test the expected allowed and denied behavior with a non-operator account. For a permissions plugin, write down the exact permission node and intended group before editing anything. An operator account may hide permission mistakes. No player-action result is available during preparation."
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "LuckPerms's installation page says initial startup needs internet access for libraries. If a restricted test machine cannot download them, retain the error and consult the maintainer's connection guidance. Do not solve this by adding an unrelated remote database or changing machine security controls."
          }
        ]
      },
      {
        "type": "step",
        "id": "read-first-error",
        "title": "5. Read the first relevant error",
        "text": "Open logs/latest.log and find the plugin's startup section. Paper documents missing dependencies, invalid plugin descriptions and duplicate plugin names as distinct failures. A missing dependency needs the maintainer's documented dependency, not another random JAR. An invalid description may indicate the wrong platform or an incomplete download. A duplicate-name error means two competing versions need to be reduced to the intended one while stopped."
      },
      {
        "type": "list",
        "ordered": false,
        "items": [
          "Plugin absent from the list: check the exact plugins directory and .jar extension.",
          "Plugin disabled: read its startup error before editing configuration.",
          "Configuration rejected: compare the named field with the same release's documentation and preserve the failing file for diagnosis.",
          "Feature behaves differently for players: check documented permissions with a non-operator account."
        ]
      },
      {
        "type": "step",
        "id": "isolate-and-rollback",
        "title": "6. Isolate a failure on the test copy",
        "text": "Stop the server, move the newly added JAR outside plugins and restart the disposable copy. If the baseline returns, retain both logs and compare the changed files. If worlds or persistent plugin data changed, restore the complete stopped backup into a fresh directory. Removing a JAR does not necessarily undo its world or data changes. Keep both copies until the restored server has been joined and checked."
      },
      {
        "type": "step",
        "id": "ask-for-help",
        "title": "7. Share a small reproducible report",
        "text": "Include server, Java and plugin versions, the source release link, the action that failed, and the first relevant error. Redact addresses, tokens and player details from logs. State which behavior you actually observed. When another plugin is involved, reproduce with the smallest necessary set on a disposable server before asking its maintainer."
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "Return to the Java SMP setup guide if the server itself cannot start or accept a local join. This draft has no installed plugin, reproduced failure or rollback result; those checks remain separate evidence tasks."
          }
        ]
      }
    ],
    "contributors": [
      {
        "name": "Deepanshu Sahu (SBlock)",
        "role": "writer",
        "profile": null,
        "consent": true,
        "identityRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md#bylines-and-permissions"
      }
    ],
    "state": "published",
    "createdAt": "2026-10-19T11:33:40Z",
    "reviewedAt": "2026-10-20T09:31:37.008Z",
    "approvedAt": "2026-10-20T09:31:37.008Z",
    "publishedAt": "2026-10-20T09:31:37.008Z",
    "updatedAt": null,
    "approval": {
      "revision": 3,
      "fingerprint": "144dd2e03802bbd3245800e7901213965b1295d8e25339dd4772d0f905d6a618",
      "actor": "INFIRALS owner",
      "role": "owner",
      "at": "2026-10-20T09:31:37.008Z",
      "reference": "docs/content/RELEASE-AUTHORIZATION-20261020.md"
    },
    "release": {
      "revision": 3,
      "fingerprint": "144dd2e03802bbd3245800e7901213965b1295d8e25339dd4772d0f905d6a618",
      "actor": "INFIRALS owner",
      "at": "2026-10-20T09:31:37.008Z",
      "reference": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
      "originalPublishedAt": "2026-10-20T09:31:37.008Z"
    },
    "sources": [
      {
        "id": "paper-plugins",
        "title": "Adding plugins",
        "url": "https://docs.papermc.io/paper/adding-plugins/",
        "publisher": "PaperMC",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "choose-plugin",
          "install-one",
          "read-first-error"
        ],
        "verificationNotes": "Read directly during C3. Publication/update date not established; recheck before release."
      },
      {
        "id": "luckperms-install",
        "title": "Installation (maintainer wiki source)",
        "url": "https://raw.githubusercontent.com/LuckPerms/wiki/master/pages/Installation.md",
        "publisher": "LuckPerms maintainers",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "choose-plugin",
          "verify-action"
        ],
        "verificationNotes": "Live wiki body read after JS-only website gave no readable text. Exact plugin binary/build and compatible Minecraft release not established; no install performed. Repository source is mutable; recheck before selecting a binary."
      },
      {
        "id": "paper-backup",
        "title": "Updating",
        "url": "https://docs.papermc.io/paper/updating/",
        "publisher": "PaperMC",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "baseline-backup",
          "isolate-and-rollback"
        ],
        "verificationNotes": "Read directly during C3. Publication/update date not established; recheck before release."
      }
    ],
    "media": [
      {
        "id": "cover-g-mc-02",
        "src": "/assets/content/articles/cover-g-mc-02.webp",
        "mobileSrc": null,
        "alt": "Illustration of SBLOCK holding paper while villagers craft paper from sugar cane.",
        "caption": "",
        "credit": "INFIRALS · AI-assisted illustration",
        "width": 1920,
        "height": 720,
        "rights": "Owner-authorized generated illustration. Supplied reference publication permission confirmed by the owner on 20 October 2026.",
        "permissionRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
        "decorative": false,
        "capturedAt": null,
        "redacted": true,
        "evidenceId": null
      },
      {
        "id": "illustration-g-mc-02-team-v2",
        "src": "/assets/content/articles/illustration-g-mc-02-team-v2.webp",
        "mobileSrc": null,
        "alt": "SBlock fits a green puzzle plug into a server while Aruhi checks it with a magnifying glass.",
        "caption": "",
        "credit": "INFIRALS · AI-assisted illustration",
        "width": 1200,
        "height": 675,
        "rights": "Owner-authorized generated illustration. Supplied reference publication permission confirmed by the owner on 20 October 2026.",
        "permissionRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
        "decorative": false,
        "capturedAt": null,
        "redacted": true,
        "evidenceId": null
      }
    ],
    "heroId": "cover-g-mc-02",
    "relatedIds": [
      "G-MC-01"
    ],
    "community": null,
    "evidence": {
      "status": "documentation-only",
      "disclosure": "AI-assisted guide prepared for INFIRALS. Documentation-based guide. LuckPerms is a proposed example, with exact release selection pending. No plugin installation, ordinary-player permission check, deliberate failure or server rollback was performed.",
      "testedVersions": [],
      "lastVerifiedAt": null,
      "reviewTrigger": "Before release, after software/policy changes, or when owner evidence arrives",
      "claims": []
    },
    "guide": {
      "prerequisites": [
        "A Paper test server with a successful local join and a checked backup.",
        "The exact Paper build, Java version and a maintainer-supported plugin release.",
        "Permission to run third-party code on the test machine. Keep personal and live server files outside the test folder."
      ],
      "outcome": "Choose a compatible plugin, make one controlled installation, and keep a way back to the last working server.",
      "troubleshooting": "Use the symptom checks above. Record the exact version and first relevant error before changing another setting."
    },
    "news": null,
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
    "privateNotes": "First public edition authorized by owner on 20 October 2026. Pre-publication revisions are retained separately in the draft archive. Assigned byline publication and supplied trophy-reference permission explicitly confirmed. No unperformed hands-on workflow test or named human review is claimed. BMSD article edition date is 18 October; online publication ledger uses the actual release-preparation date. Official source refresh attempts are recorded in the release report."
  },
  {
    "id": "G-CR-01",
    "topic": "creator",
    "slug": "obs-first-gaming-recording-stream",
    "canonicalPath": "/guides/creator/obs-first-gaming-recording-stream",
    "revision": 3,
    "kind": "guide",
    "format": "how-to",
    "language": "en",
    "audience": "beginner",
    "region": "India-first; global readers welcome",
    "title": "Record your first gaming video in OBS, then prepare a stream",
    "summary": "Build a simple capture scene, check a short local recording, and prepare a streaming checklist without starting a broadcast.",
    "body": [
      {
        "type": "paragraph",
        "text": [
          {
            "text": "A local recording gives you something concrete to inspect: readable gameplay, audible speech and a file that plays from beginning to end. Work through that before connecting a streaming account. Menu labels may vary by OBS release and operating system."
          }
        ]
      },
      {
        "type": "step",
        "id": "protect-existing-setup",
        "title": "1. Protect the existing OBS setup",
        "text": "If OBS already has personal scenes and accounts, leave that configuration alone. Use OBS's documented portable mode in a separate writable copy where supported, or ask the operator to prepare an isolated environment. A new scene collection separates sources, but it does not isolate every application setting. Note the OBS version, OS, GPU, microphone and intended recording location before testing."
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "The executable found during preparation reports OBS 32.2.2. It has not been launched or used to record during preparation, and that file version is not a claim about the newest release. No personal scenes, account connections or microphone settings were inspected."
          }
        ]
      },
      {
        "type": "step",
        "id": "recording-first",
        "title": "2. Configure for recording first",
        "text": "In the isolated setup, open Tools > Auto-Configuration Wizard and choose the recording-focused path. Inspect Settings > Output and the recording path before applying settings. Check that the folder exists and has room. Keep the wizard's result as a starting point; hardware and the game workload determine what your PC can sustain."
      },
      {
        "type": "step",
        "id": "one-game-source",
        "title": "3. Capture one game window",
        "text": "Create one scene with a clear name such as First recording. On Windows, try Game Capture and select the intended game window. For ordinary applications use Window Capture. On macOS use the appropriate macOS screen-capture source; Game Capture is Windows-only. Check the preview for the correct window and hide chat, notifications or private overlays before recording."
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "If the image is missing, make sure the game is running and the source is visible. Fullscreen games can stop rendering when you switch away from them. Review the Game Capture guide for game-specific limitations. Do not disable anti-cheat or security tools to force a capture."
          }
        ]
      },
      {
        "type": "step",
        "id": "check-audio",
        "title": "4. Check game audio and commentary separately",
        "text": "Use headphones. Watch the mixer while the game makes sound, then while you speak at your normal volume. Confirm the selected microphone is the one you intend to use. Avoid adding the same device twice through both a global device and an audio source. Make a short test with a spoken phrase over gameplay and listen back; moving meters alone cannot establish intelligibility or synchronization."
      },
      {
        "type": "step",
        "id": "output-and-clip",
        "title": "5. Record a short local sample",
        "text": "In Settings > Output, check the recording format and encoder available on your machine. OBS's recording guide recommends MKV because an interrupted recording is less likely to lose the whole file. Use Start Recording, play through movement and menus, speak a few lines, then Stop Recording. Do not click Start Streaming. Suggested test length: one or two minutes, an editorial example rather than a benchmark."
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "Open the saved file in a player. Check the beginning, a moving section and the end. Listen for clipping, repeated audio and a voice that disappears beneath the game. Confirm that what you recorded matches what you meant to capture. Keep a note of resolution, frame rate and encoder beside the clip."
          }
        ]
      },
      {
        "type": "step",
        "id": "remux-and-review",
        "title": "6. Make an editing copy if needed",
        "text": "If your editor needs MP4, use File > Remux Recordings to convert the container. Keep the original MKV until the output has been checked. Remuxing does not improve a blurred image or repair a missing microphone track. Replay the converted copy before deleting any source file."
      },
      {
        "type": "step",
        "id": "recording-problems",
        "title": "7. Change one setting and repeat the test",
        "text": "Black screen: check the selected window, source visibility and source type. Silent microphone: check the selected device and mixer mute state, then repeat a local sample. Distorted speech: lower input gain and listen again. If OBS reports rendering or encoding lag, reduce capture load, output resolution or frame rate one at a time and compare the same short scene. Record actual observations; do not describe unmeasured changes as a performance improvement."
      },
      {
        "type": "list",
        "ordered": false,
        "items": [
          "A clip that plays smoothly on this machine does not prove stream stability.",
          "A loud mixer meter does not prove clear speech.",
          "If a change makes the sample worse, return to the last recorded settings instead of changing several controls together."
        ]
      },
      {
        "type": "step",
        "id": "stream-preparation",
        "title": "8. Prepare the stream checklist",
        "text": "For a later YouTube encoder stream, check channel eligibility and the current official encoder table close to the intended session. YouTube currently requires channel verification, no live-stream restrictions in the previous 90 days and a minimum age of 16. Mobile streaming has separate requirements. Select resolution, frame rate and bitrate for sustained upload capacity; there is no universal bitrate for every PC or connection. Keep stream keys private."
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "Write down the intended platform, privacy setting, moderation plan and audio/video checks for a separately authorized stream test. No account connection, key entry, private test broadcast or live stream is part of this guide. Use the related first-video guide when your local clip is ready to edit."
          }
        ]
      }
    ],
    "contributors": [
      {
        "name": "Deepanshu Sahu (SBlock)",
        "role": "writer",
        "profile": null,
        "consent": true,
        "identityRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md#bylines-and-permissions"
      }
    ],
    "state": "published",
    "createdAt": "2026-10-19T11:33:40Z",
    "reviewedAt": "2026-10-20T09:31:37.008Z",
    "approvedAt": "2026-10-20T09:31:37.008Z",
    "publishedAt": "2026-10-20T09:31:37.008Z",
    "updatedAt": null,
    "approval": {
      "revision": 3,
      "fingerprint": "53b0f34af3c49e7aa897d54ce438f93c8cdb9008e254bee8699ab95f6939e4aa",
      "actor": "INFIRALS owner",
      "role": "owner",
      "at": "2026-10-20T09:31:37.008Z",
      "reference": "docs/content/RELEASE-AUTHORIZATION-20261020.md"
    },
    "release": {
      "revision": 3,
      "fingerprint": "53b0f34af3c49e7aa897d54ce438f93c8cdb9008e254bee8699ab95f6939e4aa",
      "actor": "INFIRALS owner",
      "at": "2026-10-20T09:31:37.008Z",
      "reference": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
      "originalPublishedAt": "2026-10-20T09:31:37.008Z"
    },
    "sources": [
      {
        "id": "obs-start",
        "title": "Quick Start Guide",
        "url": "https://obsproject.com/kb/quick-start-guide",
        "publisher": "OBS Project",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "recording-first",
          "check-audio"
        ],
        "verificationNotes": "Page displays 25 August 2021. Wizard, source and audio workflow re-read in C3; no hands-on confirmation."
      },
      {
        "id": "capture",
        "title": "Game Capture Source",
        "url": "https://obsproject.com/kb/game-capture-source",
        "publisher": "OBS Project",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "one-game-source",
          "recording-problems"
        ],
        "verificationNotes": "Read directly during C3. Publication/update date not established; recheck before release."
      },
      {
        "id": "recording",
        "title": "Standard Recording Output Guide",
        "url": "https://obsproject.com/kb/standard-recording-output-guide",
        "publisher": "OBS Project",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "output-and-clip",
          "remux-and-review"
        ],
        "verificationNotes": "Read directly during C3. Publication/update date not established; recheck before release."
      },
      {
        "id": "portable",
        "title": "Running in Portable Mode",
        "url": "https://obsproject.com/kb/portable-mode",
        "publisher": "OBS Project",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "protect-existing-setup"
        ],
        "verificationNotes": "Read directly during C3. Publication/update date not established; recheck before release."
      },
      {
        "id": "live-eligibility",
        "title": "Get started with live streaming",
        "url": "https://support.google.com/youtube/answer/2474026?hl=en",
        "publisher": "YouTube Help",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "stream-preparation"
        ],
        "verificationNotes": "Current retrieved policy: 16 minimum age, verification, prior-90-day restriction condition. No channel eligibility checked; recheck before broadcast."
      },
      {
        "id": "encoder",
        "title": "Choose live encoder settings, bitrates, and resolutions",
        "url": "https://support.google.com/youtube/answer/2853702?hl=en",
        "publisher": "YouTube Help",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "stream-preparation"
        ],
        "verificationNotes": "Read directly during C3. Publication/update date not established; recheck before release."
      }
    ],
    "media": [
      {
        "id": "cover-g-cr-01",
        "src": "/assets/content/articles/cover-g-cr-01.webp",
        "mobileSrc": null,
        "alt": "Illustration of SBLOCK seated beside OBS and YouTube Live screens, pointing toward OBS.",
        "caption": "",
        "credit": "INFIRALS · AI-assisted illustration",
        "width": 1920,
        "height": 720,
        "rights": "Owner-authorized generated illustration. Supplied reference publication permission confirmed by the owner on 20 October 2026.",
        "permissionRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
        "decorative": false,
        "capturedAt": null,
        "redacted": true,
        "evidenceId": null
      },
      {
        "id": "illustration-g-cr-01-team-v2",
        "src": "/assets/content/articles/illustration-g-cr-01-team-v2.webp",
        "mobileSrc": null,
        "alt": "SBlock catches a game video frame from a monitor in a blue-flapped envelope.",
        "caption": "",
        "credit": "INFIRALS · AI-assisted illustration",
        "width": 1200,
        "height": 675,
        "rights": "Owner-authorized generated illustration. Supplied reference publication permission confirmed by the owner on 20 October 2026.",
        "permissionRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
        "decorative": false,
        "capturedAt": null,
        "redacted": true,
        "evidenceId": null
      }
    ],
    "heroId": "cover-g-cr-01",
    "relatedIds": [
      "G-CR-02"
    ],
    "community": null,
    "evidence": {
      "status": "documentation-only",
      "disclosure": "AI-assisted guide prepared for INFIRALS. Documentation-based guide. Installed OBS file version 32.2.2 was inspected, but no scene capture, microphone listening, clip playback, remux or streaming test was performed. Hardware and operator evidence remain pending. Local recording instructions do not establish broadcast quality.",
      "testedVersions": [],
      "lastVerifiedAt": null,
      "reviewTrigger": "Before release, after software/policy changes, or when owner evidence arrives",
      "claims": []
    },
    "guide": {
      "prerequisites": [
        "OBS from its official website, a game you may record, and a folder with free space for test clips.",
        "Headphones and a microphone if you want commentary; permission from anyone whose voice appears.",
        "An isolated OBS environment or consent to change the active setup. Never overwrite someone else's scenes or settings."
      ],
      "outcome": "Build a simple capture scene, check a short local recording, and prepare a streaming checklist without starting a broadcast.",
      "troubleshooting": "Use the symptom checks above. Record the exact version and first relevant error before changing another setting."
    },
    "news": null,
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
    "privateNotes": "First public edition authorized by owner on 20 October 2026. Pre-publication revisions are retained separately in the draft archive. Assigned byline publication and supplied trophy-reference permission explicitly confirmed. No unperformed hands-on workflow test or named human review is claimed. BMSD article edition date is 18 October; online publication ledger uses the actual release-preparation date. Official source refresh attempts are recorded in the release report."
  },
  {
    "id": "G-CR-02",
    "topic": "creator",
    "slug": "first-gaming-youtube-video-thumbnail",
    "canonicalPath": "/guides/creator/first-gaming-youtube-video-thumbnail",
    "revision": 3,
    "kind": "guide",
    "format": "how-to",
    "language": "en",
    "audience": "beginner",
    "region": "India-first; global readers welcome",
    "title": "Make your first gaming YouTube video and thumbnail",
    "summary": "Turn an owned recording into a focused local export, prepare an honest thumbnail, and check the upload decisions before publishing.",
    "body": [
      {
        "type": "step",
        "id": "one-viewer-question",
        "title": "1. Give the video one job",
        "text": "Write one sentence describing what a beginner will learn or see. An example is: Find the first iron safely in a new survival world. This is a sample brief, not a claim about an existing video. Choose a beginning, a useful middle and an ending that answers that promise. Remove clips that do not help it."
      },
      {
        "type": "step",
        "id": "rights-and-files",
        "title": "2. Keep the originals and record permissions",
        "text": "Make a project folder with originals, project files, exports and thumbnail versions. Work from copies. Check the game's creator policy and the rights to music, artwork and voices before using them. Giving credit alone does not grant permission. YouTube's copyright guidance explains permissions and exceptions; it cannot certify the rights to your particular clip."
      },
      {
        "type": "step",
        "id": "first-edit",
        "title": "3. Build a simple edit",
        "text": "Shotcut is the documented example during preparation; another suitable editor can follow the same plan. Record the actual installed version before testing. Import the clip, add it to the timeline and trim the wait before the useful action. Put the explanation close to the action it describes. Save the project under a new name so you can return to the original sequence."
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "Play each join between clips and listen with headphones. Cut repeated instructions and long setup screens. Add text only where a viewer needs a name, key or short explanation. If commentary is hard to hear, lower competing audio and check the result in a fresh playback. Do not add music simply to fill silence."
          }
        ]
      },
      {
        "type": "step",
        "id": "local-export",
        "title": "4. Export a video file and play it",
        "text": "In Shotcut, saving a project preserves editing instructions; Export creates a playable file. Open Export, choose a suitable standard preset, then Export File and a new output filename. Avoid changing advanced codec controls without a reason. Wait for the export job to finish before closing the editor. No Shotcut version or export result has been tested during preparation."
      },
      {
        "type": "list",
        "ordered": false,
        "items": [
          "Play the exported file from beginning to end, not only the timeline preview.",
          "Check voice and game audio, readable labels, missing media and the final frame.",
          "Keep the source recording and project until a separately authorized upload and playback review are complete."
        ]
      },
      {
        "type": "step",
        "id": "thumbnail",
        "title": "5. Make one readable, accurate thumbnail",
        "text": "Choose a frame or illustration you have rights to use. Show the actual subject of the video and use only as much text as remains readable in a small preview. Open a reduced-size copy beside the title and check whether both still describe the same video. Keep the editable image and export a separate upload copy. No thumbnail artwork or screenshots are supplied with this guide."
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "YouTube's current custom-thumbnail page requires account verification and has separate instructions for videos and Shorts. Open the linked page and current Studio controls for the format you intend to upload. This guide does not hard-code older pixel or file-size limits: those limits were not established by the retrieved help page."
          }
        ]
      },
      {
        "type": "step",
        "id": "upload-preparation",
        "title": "6. Prepare the title, description and audience choice",
        "text": "Write a title that describes what the video actually delivers. Put essential context and permitted credits in the description. YouTube requires creators to choose whether content is made for kids; do not infer that choice solely from the game being played. Read its audience guidance and resolve uncertainty before upload. Keep the selected visibility and any publication plan in your checklist."
      },
      {
        "type": "step",
        "id": "later-upload",
        "title": "7. Upload only when you are ready",
        "text": "For a later authorized computer upload, YouTube documents Studio > Create > Upload videos, followed by file selection and video details. Check audience, thumbnail, visibility and processing before making anything public. A local export does not prove successful upload, copyright clearance or published playback. This C3 workflow ends with local preparation; no file is sent to YouTube."
      },
      {
        "type": "step",
        "id": "edit-problems",
        "title": "8. Fix the file before retrying",
        "text": "If the export contains black sections, check whether the source files moved and reconnect them in the editor. If the project opens but no playable video exists, use Export rather than Save. For unreadable thumbnail text, simplify and check again at small size. If Studio does not offer a custom thumbnail, inspect feature eligibility rather than repeatedly uploading the same file."
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "Use the related OBS guide if the source recording itself has missing audio or capture problems. Editing cannot recover a microphone track that was never recorded. Keep the first project small enough that you can check the whole exported file."
          }
        ]
      }
    ],
    "contributors": [
      {
        "name": "Deepanshu Sahu (SBlock)",
        "role": "writer",
        "profile": null,
        "consent": true,
        "identityRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md#bylines-and-permissions"
      }
    ],
    "state": "published",
    "createdAt": "2026-10-19T11:33:40Z",
    "reviewedAt": "2026-10-20T09:31:37.008Z",
    "approvedAt": "2026-10-20T09:31:37.008Z",
    "publishedAt": "2026-10-20T09:31:37.008Z",
    "updatedAt": null,
    "approval": {
      "revision": 3,
      "fingerprint": "f251d994e90cfcbc85764be719704c4a2f347982c5252433fd99f5b624ec48f4",
      "actor": "INFIRALS owner",
      "role": "owner",
      "at": "2026-10-20T09:31:37.008Z",
      "reference": "docs/content/RELEASE-AUTHORIZATION-20261020.md"
    },
    "release": {
      "revision": 3,
      "fingerprint": "f251d994e90cfcbc85764be719704c4a2f347982c5252433fd99f5b624ec48f4",
      "actor": "INFIRALS owner",
      "at": "2026-10-20T09:31:37.008Z",
      "reference": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
      "originalPublishedAt": "2026-10-20T09:31:37.008Z"
    },
    "sources": [
      {
        "id": "shotcut-start",
        "title": "Quick Start Guide",
        "url": "https://forum.shotcut.org/pub/quick-start-guide",
        "publisher": "Shotcut project",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "first-edit"
        ],
        "verificationNotes": "Read directly during C3. Publication/update date not established; recheck before release."
      },
      {
        "id": "shotcut-export",
        "title": "Export Basics",
        "url": "https://forum.shotcut.org/pub/export-basics",
        "publisher": "Shotcut project",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "local-export"
        ],
        "verificationNotes": "Read directly during C3. Publication/update date not established; recheck before release."
      },
      {
        "id": "upload",
        "title": "Upload YouTube videos (Computer)",
        "url": "https://support.google.com/youtube/answer/57407?co=GENIE.Platform%3DDesktop&hl=en",
        "publisher": "YouTube Help",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "later-upload"
        ],
        "verificationNotes": "Read directly during C3. Publication/update date not established; recheck before release."
      },
      {
        "id": "thumbnail-help",
        "title": "Add custom thumbnails on YouTube",
        "url": "https://support.google.com/youtube/answer/72431?hl=en&ssrid=ssr",
        "publisher": "YouTube Help",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "thumbnail"
        ],
        "verificationNotes": "Retrieved body confirms verification and separate format instructions. Numeric limits not established; omitted rather than copied from memory."
      },
      {
        "id": "audience",
        "title": "Set your channel or video's audience",
        "url": "https://support.google.com/youtube/answer/9527654?hl=en",
        "publisher": "YouTube Help",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "upload-preparation"
        ],
        "verificationNotes": "Read directly during C3. Publication/update date not established; recheck before release."
      },
      {
        "id": "copyright",
        "title": "Copyright on YouTube",
        "url": "https://support.google.com/youtube/answer/2797466?hl=en",
        "publisher": "YouTube Help",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "rights-and-files"
        ],
        "verificationNotes": "Read directly during C3. Publication/update date not established; recheck before release."
      }
    ],
    "media": [
      {
        "id": "cover-g-cr-02",
        "src": "/assets/content/articles/cover-g-cr-02.webp",
        "mobileSrc": null,
        "alt": "Illustration of SBLOCK beside a thumbnail editor showing a namaste pose and FIRST STREAM text.",
        "caption": "",
        "credit": "INFIRALS · AI-assisted illustration",
        "width": 1920,
        "height": 720,
        "rights": "Owner-authorized generated illustration. Supplied reference publication permission confirmed by the owner on 20 October 2026.",
        "permissionRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
        "decorative": false,
        "capturedAt": null,
        "redacted": true,
        "evidenceId": null
      },
      {
        "id": "illustration-g-cr-02-team-v2",
        "src": "/assets/content/articles/illustration-g-cr-02-team-v2.webp",
        "mobileSrc": null,
        "alt": "SBlock trims a film strip beside a selected game thumbnail on an easel.",
        "caption": "",
        "credit": "INFIRALS · AI-assisted illustration",
        "width": 1200,
        "height": 675,
        "rights": "Owner-authorized generated illustration. Supplied reference publication permission confirmed by the owner on 20 October 2026.",
        "permissionRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
        "decorative": false,
        "capturedAt": null,
        "redacted": true,
        "evidenceId": null
      }
    ],
    "heroId": "cover-g-cr-02",
    "relatedIds": [
      "G-CR-01"
    ],
    "community": null,
    "evidence": {
      "status": "documentation-only",
      "disclosure": "AI-assisted guide prepared for INFIRALS. Documentation-based guide. No owned clip, editor version, edit/export, thumbnail readability test or Studio upload was tested. Footage rights and contributor/operator evidence remain pending. No external upload or publication occurred.",
      "testedVersions": [],
      "lastVerifiedAt": null,
      "reviewTrigger": "Before release, after software/policy changes, or when owner evidence arrives",
      "claims": []
    },
    "guide": {
      "prerequisites": [
        "Footage you own or have permission to edit, with consent for recorded voices.",
        "An editor your device can run, enough storage for originals and exports, and an image editor.",
        "A working local recording; a YouTube account is needed only for a later authorized upload."
      ],
      "outcome": "Turn an owned recording into a focused local export, prepare an honest thumbnail, and check the upload decisions before publishing.",
      "troubleshooting": "Use the symptom checks above. Record the exact version and first relevant error before changing another setting."
    },
    "news": null,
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
    "privateNotes": "First public edition authorized by owner on 20 October 2026. Pre-publication revisions are retained separately in the draft archive. Assigned byline publication and supplied trophy-reference permission explicitly confirmed. No unperformed hands-on workflow test or named human review is claimed. BMSD article edition date is 18 October; online publication ledger uses the actual release-preparation date. Official source refresh attempts are recorded in the release report."
  },
  {
    "id": "G-ES-01",
    "topic": "esports",
    "slug": "amateur-tournament-entry-checklist",
    "canonicalPath": "/guides/esports/amateur-tournament-entry-checklist",
    "revision": 3,
    "kind": "guide",
    "format": "how-to",
    "language": "en",
    "audience": "beginner",
    "region": "India-first; global readers welcome",
    "title": "Enter your first amateur esports tournament",
    "summary": "Check eligibility, roster, timing and dispute rules before committing your team to an event.",
    "body": [
      {
        "type": "paragraph",
        "text": [
          {
            "text": "Start with the rules for one competition. A game publisher's community policy, a tournament organizer's rulebook and the current event page serve different purposes. A checklist from another game cannot establish your eligibility. The worked documentation example here is Riot's VALORANT Premier framework, not an announcement that a particular stage is open."
          }
        ]
      },
      {
        "type": "step",
        "id": "official-event",
        "title": "1. Identify the organizer and authoritative rules",
        "text": "Follow links from the publisher or organizer's verified website. Save the exact rules URL, revision if shown, event region and the time you checked it. Compare registration notices with the rulebook. If they conflict, ask through the official support route before entering. Do not submit identity documents, payments or credentials to an unofficial contact."
      },
      {
        "type": "step",
        "id": "eligibility",
        "title": "2. Check every player",
        "text": "Write down the event's age, residency, account, rank, platform and device conditions. Mark each checked, failed or unresolved. Do not assume an Indian player is eligible for every South Asia or global event. For Premier, Riot's joining page currently lists continued SMS verification, at least one lifetime ranked placement and an account in good standing. Contender/Invite has additional eligibility requirements; use that division's rules."
      },
      {
        "type": "step",
        "id": "roster",
        "title": "3. Confirm roster and substitution rules",
        "text": "Record the players who consent to join, permitted substitutes, roster deadlines and who can make changes. Premier's team-management page describes teams of five to seven and a zone choice that locks after the first match, with a separate Contender/Invite policy. Its joining rules also restrict changes that would move a team into another division after the first match. Recheck in the client before removing someone."
      },
      {
        "type": "step",
        "id": "timezones",
        "title": "4. Put every deadline in a named timezone",
        "text": "Keep the organizer's original date and timezone beside your local conversion. Distinguish registration, check-in, queue opening and match start. Premier's schedule and queue windows are shown in its client, so this guide cannot supply a current stage deadline. Example conversion only: 12:00 UTC is 17:30 IST on the same date. This is arithmetic, not an actual event time."
      },
      {
        "type": "code",
        "language": "text",
        "text": "Blank entry sheet\nCompetition / stage:\nOfficial rules URL and revision:\nGame / platform / region:\nEligibility checked for each consenting player:\nRoster and substitute deadline (original timezone / IST):\nCheck-in or queue window (original timezone / IST):\nMatch format / server selection:\nDisconnect / pause / dispute rule:\nOfficial support route:\nUnresolved questions and go/no-go decision:",
        "caption": "Original blank checklist. Empty fields do not represent a registered or eligible team."
      },
      {
        "type": "step",
        "id": "match-rules",
        "title": "5. Read the rules that matter during a match",
        "text": "Before accepting a slot, find the format, map choices, scoring, allowed equipment/software, anti-cheat, conduct and disconnect procedures in the applicable competition rules. Know who may request a pause and how to submit a dispute. Do not assume a replay or screenshot is accepted evidence; record the exact official requirement. Keep personal team communication private unless participants agree otherwise."
      },
      {
        "type": "step",
        "id": "technical-ready",
        "title": "6. Rehearse the local preparation",
        "text": "Ask each player to check game updates, input devices, headphones and access to the correct account in advance. Agree who watches the clock and who contacts an official. A technical rehearsal can reveal missing equipment; it cannot guarantee a stable match connection. Do not run third-party competitive tools unless the current rules permit them."
      },
      {
        "type": "step",
        "id": "go-no-go",
        "title": "7. Make an explicit go/no-go decision",
        "text": "Proceed only when all required players and rules are confirmed, the roster is valid, and the official timing fits the team's availability. Pause if a rule, deadline, fee or contact cannot be verified. For Premier account penalties, linked support pages differ in how they describe restriction duration; do not infer a fixed cooldown from an older page. Check current client eligibility and ask Riot support about an affected account."
      },
      {
        "type": "list",
        "ordered": false,
        "items": [
          "Invite fails: check existing team membership, current eligibility and division restrictions.",
          "Schedule is missing: use the official client/event page; do not invent an IST deadline.",
          "Rule versions disagree: retain both links and resolve the conflict before entry.",
          "A player is unavailable: use the organizer's substitute rules rather than sharing accounts."
        ]
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "No registration, payment, roster creation or tournament participation occurred during preparation. Use the related practice guide to plan a session after your team agrees its availability. Recheck event-specific information close to entry; this reusable checklist does not certify any player or event."
          }
        ]
      }
    ],
    "contributors": [
      {
        "name": "Deepanshu Sahu (SBlock)",
        "role": "writer",
        "profile": null,
        "consent": true,
        "identityRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md#bylines-and-permissions"
      }
    ],
    "state": "published",
    "createdAt": "2026-10-19T11:33:40Z",
    "reviewedAt": "2026-10-20T09:31:37.008Z",
    "approvedAt": "2026-10-20T09:31:37.008Z",
    "publishedAt": "2026-10-20T09:31:37.008Z",
    "updatedAt": null,
    "approval": {
      "revision": 3,
      "fingerprint": "562776785e497855de6a22fab554f8dfb0222c12508ede3bf46e5a320a3eb06c",
      "actor": "INFIRALS owner",
      "role": "owner",
      "at": "2026-10-20T09:31:37.008Z",
      "reference": "docs/content/RELEASE-AUTHORIZATION-20261020.md"
    },
    "release": {
      "revision": 3,
      "fingerprint": "562776785e497855de6a22fab554f8dfb0222c12508ede3bf46e5a320a3eb06c",
      "actor": "INFIRALS owner",
      "at": "2026-10-20T09:31:37.008Z",
      "reference": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
      "originalPublishedAt": "2026-10-20T09:31:37.008Z"
    },
    "sources": [
      {
        "id": "premier-hub",
        "title": "Premier Guide",
        "url": "https://support.riotgames.com/en-us/valorant/gameplay/premier-guide/",
        "publisher": "Riot Games",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "official-event",
          "match-rules"
        ],
        "verificationNotes": "Read directly during C3. Publication/update date not established; recheck before release."
      },
      {
        "id": "premier-join",
        "title": "Premier: Joining & Leaving Teams",
        "url": "https://support.riotgames.com/en-us/valorant/gameplay/premier-joining-leaving-teams/",
        "publisher": "Riot Games",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "eligibility",
          "roster",
          "timezones",
          "go-no-go"
        ],
        "verificationNotes": "Page displays 30 March 2026. Newer eligibility wording is severity-dependent; do not turn older team-page 30-day wording into a universal cooldown. Client/current-stage evidence pending."
      },
      {
        "id": "premier-team",
        "title": "Premier: Team Creation & Management",
        "url": "https://support.riotgames.com/en-us/valorant/gameplay/premier-team-creation-management/",
        "publisher": "Riot Games",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "roster"
        ],
        "verificationNotes": "Page displays 7 July 2025. Used for roster/zone framework only; conflict on penalty duration explicitly unresolved for affected accounts."
      }
    ],
    "media": [
      {
        "id": "cover-g-es-01",
        "src": "/assets/content/articles/cover-g-es-01.webp",
        "mobileSrc": null,
        "alt": "Illustration of SBLOCK celebrating at a mobile esports desk with three silhouette teammates.",
        "caption": "",
        "credit": "INFIRALS · AI-assisted illustration",
        "width": 1920,
        "height": 720,
        "rights": "Owner-authorized generated illustration. Supplied reference publication permission confirmed by the owner on 20 October 2026.",
        "permissionRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
        "decorative": false,
        "capturedAt": null,
        "redacted": true,
        "evidenceId": null
      },
      {
        "id": "illustration-g-es-01-team-v2",
        "src": "/assets/content/articles/illustration-g-es-01-team-v2.webp",
        "mobileSrc": null,
        "alt": "SBlock, Aruhi, BEASTwyy and Rashmi carry a large entry ticket through a gate with a red flag.",
        "caption": "",
        "credit": "INFIRALS · AI-assisted illustration",
        "width": 1200,
        "height": 675,
        "rights": "Owner-authorized generated illustration. Supplied reference publication permission confirmed by the owner on 20 October 2026.",
        "permissionRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
        "decorative": false,
        "capturedAt": null,
        "redacted": true,
        "evidenceId": null
      }
    ],
    "heroId": "cover-g-es-01",
    "relatedIds": [
      "G-ES-02"
    ],
    "community": null,
    "evidence": {
      "status": "documentation-only",
      "disclosure": "AI-assisted guide prepared for INFIRALS. Documentation-based checklist with a VALORANT Premier framework example. No current stage, Indian player eligibility, client queue window, captain walkthrough, registration or played match was verified. Event-specific details remain pending.",
      "testedVersions": [],
      "lastVerifiedAt": null,
      "reviewTrigger": "Before release, after software/policy changes, or when owner evidence arrives",
      "claims": []
    },
    "guide": {
      "prerequisites": [
        "The organizer's official event page and current rules for your game, platform and region.",
        "Each player's own account and consent to take part; no shared accounts or borrowed identity.",
        "A captain or coordinator who can confirm the roster and local availability."
      ],
      "outcome": "Check eligibility, roster, timing and dispute rules before committing your team to an event.",
      "troubleshooting": "Use the symptom checks above. Record the exact version and first relevant error before changing another setting."
    },
    "news": null,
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
    "privateNotes": "First public edition authorized by owner on 20 October 2026. Pre-publication revisions are retained separately in the draft archive. Assigned byline publication and supplied trophy-reference permission explicitly confirmed. No unperformed hands-on workflow test or named human review is claimed. BMSD article edition date is 18 October; online publication ledger uses the actual release-preparation date. Official source refresh attempts are recorded in the release report."
  },
  {
    "id": "G-ES-02",
    "topic": "esports",
    "slug": "beginner-team-practice-routine",
    "canonicalPath": "/guides/esports/beginner-team-practice-routine",
    "revision": 3,
    "kind": "guide",
    "format": "how-to",
    "language": "en",
    "audience": "beginner",
    "region": "India-first; global readers welcome",
    "title": "Build a beginner team practice routine",
    "summary": "Plan a manageable session with one focus, a short review and a written next step your team can revisit.",
    "body": [
      {
        "type": "paragraph",
        "text": [
          {
            "text": "Choose one problem the team recognizes. For a beginner VALORANT group, that might be announcing when a teammate needs a trade, or naming who watches a route. The routine below is an editorial suggestion with illustrative durations. It has not been tested with a team and carries no promise of rank or win-rate improvement."
          }
        ]
      },
      {
        "type": "step",
        "id": "agree-session",
        "title": "1. Agree the session before starting",
        "text": "Ask when each person can arrive and must leave. State the single focus and who will keep notes. If the group cannot stay for a full match, choose a shorter practice activity rather than starting a match someone will need to abandon. Do not count another person's availability as consent to record their voice."
      },
      {
        "type": "step",
        "id": "roles-and-words",
        "title": "2. Define the call you want to practise",
        "text": "Write one observable behavior. Example: after seeing an opponent, name the location and number seen before discussing what happened. Agree the location words and who makes the next decision. Choose roles for this session, not permanent labels for players. Keep criticism about the decision or communication, with room for a teammate to explain what they saw."
      },
      {
        "type": "step",
        "id": "sample-session",
        "title": "3. Use a small session plan",
        "text": "The following 60-minute block is a planning example, not a required match length. Adjust it to your group. The 20-minute practice block fits a drill or agreed short activity; it does not promise that a full VALORANT match will finish in that window. Reserve more time or choose a different activity when a full match is the goal."
      },
      {
        "type": "table",
        "caption": "Illustrative 60-minute session; no results recorded",
        "columns": [
          "Minutes",
          "Activity",
          "What to note"
        ],
        "rows": [
          [
            "0–5",
            "Agree focus and roles",
            "One behavior to watch"
          ],
          [
            "5–15",
            "Individual warm-up",
            "Comfort with controls"
          ],
          [
            "15–35",
            "Focused team drill or short activity",
            "One example of the agreed call"
          ],
          [
            "35–40",
            "Break",
            "Whether to continue"
          ],
          [
            "40–55",
            "Review one situation",
            "What each player knew"
          ],
          [
            "55–60",
            "Choose the next action",
            "One change for next session"
          ]
        ]
      },
      {
        "type": "step",
        "id": "drill",
        "title": "4. Practise a decision you can describe",
        "text": "For a VALORANT example, walk through one route in a permitted custom mode and agree when the second player can respond to the first player's information. Keep the drill small enough to repeat. Check the current client options and rules before relying on a feature. If an opponent or full team is unavailable, practise the communication sequence and label it a walkthrough rather than a scrim."
      },
      {
        "type": "step",
        "id": "review-evidence",
        "title": "5. Review one situation with evidence",
        "text": "Use a replay if the mode and current client support it, or write notes immediately after the situation. Riot's 12.10 patch notes say custom-game replay recording must be enabled by the lobby owner before each new game. Confirm that option before a planned review and get recording consent. This is a documented feature, not a client test conducted during preparation."
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "Pause on one decision. Ask what information was visible, which call was made, and what a teammate could reasonably do next. Avoid turning a single round into a judgment about the player. If the recording is missing, review notes with that limitation instead of reconstructing precise timings from memory."
          }
        ]
      },
      {
        "type": "step",
        "id": "session-log",
        "title": "6. Keep a short private log",
        "text": "Record the actual date, game build, focus, consenting participants, session length, one observed obstacle and one action for next time. Leave results blank until a session has happened. Recordings and handles stay private unless their owners agree to sharing. A small note that changes the next session is enough; a public scorecard is unnecessary."
      },
      {
        "type": "code",
        "language": "text",
        "text": "Blank session log\nDate / timezone:\nGame / build / mode:\nConsent and recording choice:\nPlanned focus:\nActual duration:\nObserved situation:\nWhat the team agreed to change:\nNext session question:",
        "caption": "Original unfilled example. No participants, match results or improvement figures are implied."
      },
      {
        "type": "step",
        "id": "adjust",
        "title": "7. Adjust to what actually happened",
        "text": "If arrivals consumed the session, shorten setup next time. If calls overlapped, agree who leads the next drill. If someone is tired or uncomfortable, pause or end the session. Change one part of the plan before comparing sessions. A win does not prove the routine worked, and a loss does not by itself show that the agreed behavior failed."
      },
      {
        "type": "list",
        "ordered": false,
        "items": [
          "Missing replay: check mode support and the pre-game recording option; use notes if evidence is unavailable.",
          "Nobody shares the same free hour: agree a shorter activity that fits rather than assigning attendance by assumption.",
          "Review turns into blame: return to what was known at the decision point and let each person speak.",
          "A tournament is next: read its actual rules and timing with the related entry checklist."
        ]
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "For another game, replace the mode, roles and drill with that game's official options. Keep the session log and one-focus approach as suggestions, and test whether they fit your team. No coached session, participant feedback or competitive outcome is claimed here."
          }
        ]
      }
    ],
    "contributors": [
      {
        "name": "Deepanshu Sahu (SBlock)",
        "role": "writer",
        "profile": null,
        "consent": true,
        "identityRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md#bylines-and-permissions"
      }
    ],
    "state": "published",
    "createdAt": "2026-10-19T11:33:40Z",
    "reviewedAt": "2026-10-20T09:31:37.008Z",
    "approvedAt": "2026-10-20T09:31:37.008Z",
    "publishedAt": "2026-10-20T09:31:37.008Z",
    "updatedAt": null,
    "approval": {
      "revision": 3,
      "fingerprint": "ecf1f1dbf2b9c1aba2f90dfbf455b1ebc60b829fa0f9373931f61dc43e996f7a",
      "actor": "INFIRALS owner",
      "role": "owner",
      "at": "2026-10-20T09:31:37.008Z",
      "reference": "docs/content/RELEASE-AUTHORIZATION-20261020.md"
    },
    "release": {
      "revision": 3,
      "fingerprint": "ecf1f1dbf2b9c1aba2f90dfbf455b1ebc60b829fa0f9373931f61dc43e996f7a",
      "actor": "INFIRALS owner",
      "at": "2026-10-20T09:31:37.008Z",
      "reference": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
      "originalPublishedAt": "2026-10-20T09:31:37.008Z"
    },
    "sources": [
      {
        "id": "replay-patch",
        "title": "VALORANT Patch Notes 12.10",
        "url": "https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-12-10/",
        "publisher": "Riot Games",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "review-evidence"
        ],
        "verificationNotes": "27 May 2026 patch note: custom lobby owner must enable recording before each game. This is a feature-source version, not the current installed build or a tested replay."
      },
      {
        "id": "practice-rules",
        "title": "Premier: Team Creation & Management",
        "url": "https://support.riotgames.com/en-us/valorant/gameplay/premier-team-creation-management/",
        "publisher": "Riot Games",
        "publishedAt": null,
        "accessedAt": "2026-10-19T11:33:40Z",
        "primary": true,
        "supports": [
          "drill"
        ],
        "verificationNotes": "Official framework includes scheduled practice matches; this proposed drill/session is original editorial advice, not Riot coaching guidance or a claim that a queue is currently available."
      }
    ],
    "media": [
      {
        "id": "cover-g-es-02",
        "src": "/assets/content/articles/cover-g-es-02.webp",
        "mobileSrc": null,
        "alt": "Illustration of SBLOCK carrying a laptop and backpack toward a group on a college campus.",
        "caption": "",
        "credit": "INFIRALS · AI-assisted illustration",
        "width": 1920,
        "height": 720,
        "rights": "Owner-authorized generated illustration. Supplied reference publication permission confirmed by the owner on 20 October 2026.",
        "permissionRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
        "decorative": false,
        "capturedAt": null,
        "redacted": true,
        "evidenceId": null
      },
      {
        "id": "illustration-g-es-02-team-v2",
        "src": "/assets/content/articles/illustration-g-es-02-team-v2.webp",
        "mobileSrc": null,
        "alt": "SBlock circles a mistake with a red pencil while Aruhi, BEASTwyy and Rashmi review the game board.",
        "caption": "",
        "credit": "INFIRALS · AI-assisted illustration",
        "width": 1200,
        "height": 675,
        "rights": "Owner-authorized generated illustration. Supplied reference publication permission confirmed by the owner on 20 October 2026.",
        "permissionRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
        "decorative": false,
        "capturedAt": null,
        "redacted": true,
        "evidenceId": null
      }
    ],
    "heroId": "cover-g-es-02",
    "relatedIds": [
      "G-ES-01"
    ],
    "community": null,
    "evidence": {
      "status": "documentation-only",
      "disclosure": "AI-assisted guide prepared for INFIRALS. Untested editorial practice suggestion. VALORANT is the documentation example; owner game/team choice and consent are pending. No session, client feature, replay playback, participant feedback or effectiveness result was tested.",
      "testedVersions": [],
      "lastVerifiedAt": null,
      "reviewTrigger": "Before release, after software/policy changes, or when owner evidence arrives",
      "claims": []
    },
    "guide": {
      "prerequisites": [
        "Willing teammates, an agreed game/platform and a realistic shared time window.",
        "A permitted practice mode and a way to take notes; recording needs participants' consent.",
        "Current game/client access for feature checks. The example below uses VALORANT; adapt drills to your game."
      ],
      "outcome": "Plan a manageable session with one focus, a short review and a written next step your team can revisit.",
      "troubleshooting": "Use the symptom checks above. Record the exact version and first relevant error before changing another setting."
    },
    "news": null,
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
    "privateNotes": "First public edition authorized by owner on 20 October 2026. Pre-publication revisions are retained separately in the draft archive. Assigned byline publication and supplied trophy-reference permission explicitly confirmed. No unperformed hands-on workflow test or named human review is claimed. BMSD article edition date is 18 October; online publication ledger uses the actual release-preparation date. Official source refresh attempts are recorded in the release report."
  },
  {
    "id": "N-ES-BMSD-2026",
    "revision": 4,
    "kind": "news",
    "format": "story",
    "topic": "esports",
    "slug": "soul-win-bmsd-2026",
    "canonicalPath": "/news/esports/soul-win-bmsd-2026",
    "language": "en",
    "audience": "beginner",
    "region": "India; BGMI",
    "title": "SOUL win BMSD 2026 with 155 points",
    "summary": "SOUL's 155-point BMSD win secured their PMGC Gauntlet berth. The top six earned BMIC places; see all 16 teams in KRAFTON's Grand Finals table.",
    "body": [
      {
        "type": "paragraph",
        "text": [
          {
            "text": "SOUL won BGMI Showdown 2026, with KRAFTON India Esports announcing the champions on 18 October. The organizer's Grand Finals table lists SOUL first with 155 points from 18 matches, ahead of Gladiators Esports on 141 and iQOO 8BIT on 140."
          }
        ]
      },
      {
        "type": "heading",
        "id": "podium",
        "title": "All 16 teams in the Grand Finals standings",
        "level": 2
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "KRAFTON's official table lists all 16 finalists. Gladiators Esports and iQOO 8BIT are named in the organizer's runners-up announcement; the remaining team abbreviations below follow the published graphic. Its qualification marker covers the first six positions."
          }
        ]
      },
      {
        "type": "table",
        "caption": "KRAFTON's Grand Finals standings and six BMIC qualifiers; checked on 19 October 2026",
        "columns": [
          "Position",
          "Team",
          "Matches",
          "Finishes",
          "Position points",
          "Total",
          "Chicken Dinners",
          "BMIC berth"
        ],
        "rows": [
          [
            "1",
            "SOUL",
            "18",
            "103",
            "52",
            "155",
            "2",
            "Qualified"
          ],
          [
            "2",
            "Gladiators Esports",
            "18",
            "83",
            "58",
            "141",
            "2",
            "Qualified"
          ],
          [
            "3",
            "iQOO 8BIT",
            "18",
            "89",
            "51",
            "140",
            "3",
            "Qualified"
          ],
          [
            "4",
            "K9",
            "18",
            "83",
            "52",
            "135",
            "2",
            "Qualified"
          ],
          [
            "5",
            "BLEG",
            "18",
            "83",
            "50",
            "133",
            "2",
            "Qualified"
          ],
          [
            "6",
            "OR",
            "18",
            "87",
            "36",
            "123",
            "1",
            "Qualified"
          ],
          [
            "7",
            "V1BA",
            "18",
            "83",
            "39",
            "122",
            "2",
            "—"
          ],
          [
            "8",
            "WELT",
            "18",
            "75",
            "45",
            "120",
            "2",
            "—"
          ],
          [
            "9",
            "NINZ",
            "18",
            "75",
            "38",
            "113",
            "0",
            "—"
          ],
          [
            "10",
            "TAG",
            "18",
            "59",
            "39",
            "98",
            "1",
            "—"
          ],
          [
            "11",
            "RNTX",
            "18",
            "70",
            "19",
            "89",
            "1",
            "—"
          ],
          [
            "12",
            "MYTH",
            "18",
            "64",
            "24",
            "88",
            "0",
            "—"
          ],
          [
            "13",
            "WF",
            "18",
            "64",
            "21",
            "85",
            "0",
            "—"
          ],
          [
            "14",
            "NBE",
            "18",
            "60",
            "23",
            "83",
            "0",
            "—"
          ],
          [
            "15",
            "GODL",
            "18",
            "53",
            "15",
            "68",
            "0",
            "—"
          ],
          [
            "16",
            "GENS",
            "18",
            "53",
            "14",
            "67",
            "0",
            "—"
          ]
        ]
      },
      {
        "type": "heading",
        "id": "points",
        "title": "How the totals compare",
        "level": 2
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "SOUL's total combines 103 finishes and 52 position points. That put them 14 points ahead of Gladiators and 15 ahead of 8BIT in the published table. Gladiators and 8BIT were separated by one point."
          }
        ]
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "The breakdown matters when reading a BGMI result: the finishes column and position-points column contribute to the overall total. Looking at either column alone would miss the complete score. These figures describe the organizer's table, rather than a reconstruction of individual matches."
          }
        ]
      },
      {
        "type": "heading",
        "id": "top-moments",
        "title": "Five turning points from the Grand Finals",
        "level": 2
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "The final table tells you who won. The route there ran through restarted matches, a recovery from 14th place and two closing wins that still left a team outside the qualification places."
          }
        ]
      },
      {
        "type": "heading",
        "id": "day-one-rehosts",
        "title": "1. Day 1: the results that had to be replayed",
        "level": 3
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "Nebula had already celebrated a nine-finish Chicken Dinner in the original fourth match. The official Day 1 broadcast shows their WWCD team-stats graphic at around 3:20:45. Then the evening changed: Matches 4 and 5 were rehosted, wiping those provisional results from the accepted scores."
          }
        ]
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "TalkEsport reported that four squads had player IDs in the fifth-match lobby while their players were absent from the stage. K9 picked up 16 finishes from those idle opponents before the restart; those finishes did not count either. In the accepted Match 4 result, TAG took the win. Nebula ended Day 1 on 20 points without a counted Chicken Dinner. The broadcast confirms their original win, but the available reporting does not establish a specific ping-related cause for the rehosts."
          }
        ]
      },
      {
        "type": "heading",
        "id": "gladiators-comeback",
        "title": "2. Gladiators turned 18 points into a runner-up finish",
        "level": 3
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "Gladiators ended Day 1 in 14th place with just 18 points. Their recovery started on Day 2, including a 23-point Chicken Dinner in Match 8. They reached 73 points and eighth place by the end of the day, then added another 68 points on the final day to finish second on 141. Across the last two days they gained 123 points. A start that looked like damage limitation ended one point above 8BIT on the podium."
          }
        ]
      },
      {
        "type": "heading",
        "id": "soul-day-two-finale",
        "title": "3. SOUL's closing Miramar win put them back in reach",
        "level": 3
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "SOUL closed Day 2 with a 20-point Chicken Dinner in Match 12 on Miramar. It took them into the final day in fourth place on 88 points, 28 behind leaders 8BIT. SOUL still needed to make up those 28 points on Sunday. They went on to score 67 on Day 3, turning the previous evening's recovery into a title challenge."
          }
        ]
      },
      {
        "type": "heading",
        "id": "smash-race",
        "title": "4. 8BIT set the target; SOUL came close to ending it early",
        "level": 3
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "8BIT led after both opening days: 63 points after Day 1, then 116 with three Chicken Dinners after Day 2. Under the reported Smash format, their total set a 126-point target. Reaching it made a team eligible; winning a later match would then secure the championship. 8BIT added only 24 points on the last day and finished third on 140."
          }
        ]
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "SOUL passed the target with their Match 14 win, reaching 127 points. Match 17 offered a chance to finish the tournament through Smash, but V1BA beat them to the Chicken Dinner. V1BA won Match 18 too, so no eligible team converted a later win. The trophy was decided by the final points table, with SOUL on top."
          }
        ]
      },
      {
        "type": "heading",
        "id": "v1ba-one-point",
        "title": "5. Two wins, one point short for V1BA",
        "level": 3
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "V1BA won the final two matches, yet still finished seventh on 122 points. Outrage held the sixth and final BMIC place on 123. V1BA had started the day on 55, so their final-day return was 67 points, the same as SOUL. Two late Chicken Dinners had changed the championship race, but they could not close the gap to the qualification line."
          }
        ]
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "The last fight made that margin painful. BLEG's final survivor, Ralphie, went down in Molotov flames while V1BA's finish counter stayed at eight. The closing seconds of the official Match 18 broadcast show V1BA getting the Chicken Dinner with eight finishes; no ninth finish was added for the final opponent."
          }
        ]
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "That missing finish would have brought V1BA level with Outrage on 123. It would have sent the qualification decision to the applicable tie-break rules; the point alone was not an automatic BMIC ticket. As the scores stood, V1BA had won both closing games and still finished just below the cutoff."
          }
        ]
      },
      {
        "type": "heading",
        "id": "event-context",
        "title": "Where this fits in the BGMI calendar",
        "level": 2
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "KRAFTON's event announcement scheduled BMSD from 22 September to 18 October 2026 as an invitation-only competition for 48 teams. The Grand Finals standings above is the final-stage result; it is not a table combining every stage of that event."
          }
        ]
      },
      {
        "type": "heading",
        "id": "bmic-qualification",
        "title": "Six BMSD teams move on to BMIC 2026",
        "level": 2
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "The top six in the final table earned India's six BMSD qualification places at the BGMI International Cup (BMIC) 2026: SOUL, Gladiators Esports, iQOO 8BIT, K9, BLEG and OR. The last of those places went to OR on 123 points; V1BA finished one point behind on 122 and outside the six-team cutoff."
          }
        ]
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "KRAFTON has scheduled BMIC for 30 October–1 November 2026 in Mumbai, bringing 16 teams from India, South Korea and Japan together. BMIC is a separate international tournament. A place in that field should not be confused with a place at PMGC."
          }
        ]
      },
      {
        "type": "heading",
        "id": "pmgc-qualification",
        "title": "SOUL have a direct PMGC Gauntlet berth",
        "level": 2
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "SOUL's BMSD title also secured their place at the PUBG MOBILE Global Championship (PMGC) 2026. In their own official victory announcement, the team confirmed that they will represent India in the PMGC Gauntlet. Publisher Level Infinite has confirmed Türkiye (Turkey) as the host country for PMGC 2026."
          }
        ]
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "That is a direct berth into the Gauntlet Stage, not a direct place in the Grand Finals. SOUL therefore head into BMIC already holding a PMGC place. This report does not infer which other teams will reach PMGC through BMIC or how any overlapping qualification slots would be reassigned."
          }
        ]
      },
      {
        "type": "heading",
        "id": "result-status",
        "title": "Result status and official updates",
        "level": 2
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "The official graphic warns that standings can change if negative points are applied. The figures here reflect the organizer's posts checked on 19 October. The official champion, standings and qualification captions were checked again on 20 October. Consult the linked organizer posts for later adjustments."
          }
        ]
      },
      {
        "type": "paragraph",
        "text": [
          {
            "text": "Follow the organizer's standings and qualification notices for later changes. Prize payments, individual awards, PMGC match dates and any slot-reallocation scenarios remain outside this report's verified scope."
          }
        ]
      }
    ],
    "contributors": [
      {
        "name": "Priyanshu Sahu (BEASTwyy)",
        "role": "writer",
        "profile": null,
        "consent": true,
        "identityRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md#bylines-and-permissions"
      }
    ],
    "state": "published",
    "createdAt": "2026-10-19T12:03:00Z",
    "reviewedAt": "2026-10-20T09:31:37.008Z",
    "approvedAt": "2026-10-20T09:31:37.008Z",
    "publishedAt": "2026-10-20T09:31:37.008Z",
    "updatedAt": null,
    "approval": {
      "revision": 4,
      "fingerprint": "403a91708044a8e1ec2a6c33507ca591e7f2a8742c1f4707121d2f716500395d",
      "actor": "INFIRALS owner",
      "role": "owner",
      "at": "2026-10-20T09:31:37.008Z",
      "reference": "docs/content/RELEASE-AUTHORIZATION-20261020.md"
    },
    "release": {
      "revision": 4,
      "fingerprint": "403a91708044a8e1ec2a6c33507ca591e7f2a8742c1f4707121d2f716500395d",
      "actor": "INFIRALS owner",
      "at": "2026-10-20T09:31:37.008Z",
      "reference": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
      "originalPublishedAt": "2026-10-20T09:31:37.008Z"
    },
    "sources": [
      {
        "id": "kie-winner",
        "title": "BMSD 2026 champion announcement",
        "url": "https://www.instagram.com/p/Deop6D0zouX/",
        "publisher": "KRAFTON India Esports",
        "primary": true,
        "publishedAt": "2026-10-18T12:15:27.000Z",
        "accessedAt": "2026-10-20T09:31:36.562Z",
        "supports": [
          "lead: SOUL champion; announcement calendar date"
        ],
        "verificationNotes": "Read directly in the browser on the verified organizer account, co-posted with soulesportsofficial. First post time element recorded; caption marked Edited. No comments used as evidence. Web fetch failed; original browser page succeeded. Release-time direct official-page metadata read confirms the champion/standings/qualification statement in the caption. This does not establish a complete review of every image or later post."
      },
      {
        "id": "kie-standings",
        "title": "BMSD 2026 Grand Finals overall standings",
        "url": "https://www.instagram.com/kraftonindiaesports/p/DeosFIRE6Of/",
        "publisher": "KRAFTON India Esports",
        "primary": true,
        "publishedAt": "2026-10-18T12:31:21.000Z",
        "accessedAt": "2026-10-20T09:31:36.000Z",
        "supports": [
          "podium",
          "points",
          "result-status",
          "bmic-qualification: official graphic marks ranks 1–6 for BMIC"
        ],
        "verificationNotes": "Original verified-account scoreboard re-read in browser for revision 2. All 16 matches/finish/position/total/WWCD rows transcribed; left-side BMIC qualifier bracket spans positions 1–6. Totals and cutoff independently calculated. Team codes below podium retained as shown rather than expanded from memory. Graphic still warns about negative-point adjustments. Release-time direct official-page metadata read confirms the champion/standings/qualification statement in the caption. This does not establish a complete review of every image or later post."
      },
      {
        "id": "kie-podium",
        "title": "BMSD 2026 runners-up announcement",
        "url": "https://www.instagram.com/kraftonindiaesports/p/Deoq-8BE19Q/",
        "publisher": "KRAFTON India Esports",
        "primary": true,
        "publishedAt": null,
        "accessedAt": "2026-10-19T12:03:00Z",
        "supports": [
          "podium: GDR is Gladiators Esports; 8BIT is iQOO 8BIT"
        ],
        "verificationNotes": "Original verified-account caption read directly; calendar date shown as 18 October in image label. Exact publication instant not captured for this post; null retained."
      },
      {
        "id": "krafton-schedule",
        "title": "KRAFTON India announces BMSD and BMIC in H2 2026",
        "url": "https://www.linkedin.com/posts/kraftoninc-india_kraftonforindia-gamingforindia-bgmi-activity-7485252349389643776-GtHg",
        "publisher": "KRAFTON India",
        "primary": true,
        "publishedAt": null,
        "accessedAt": "2026-10-19T12:03:00Z",
        "supports": [
          "event-context: 22 September–18 October 2026, 48 invited teams",
          "bmic-qualification: BMIC 30 October–1 November, Mumbai, 16 teams from India/Korea/Japan"
        ],
        "verificationNotes": "Read official KRAFTON India post body. Relative publication label only; exact publication instant unknown. Schedule is calendar-date evidence, not actual match start/end times."
      },
      {
        "id": "soul-pmgc",
        "title": "SOUL confirm BMSD title and PMGC Gauntlet qualification",
        "url": "https://www.instagram.com/soulesportsofficial/p/DeoscvnuFQd/",
        "publisher": "SouL Official / iQOO Esports",
        "primary": true,
        "publishedAt": "2026-10-18T12:35:55.000Z",
        "accessedAt": "2026-10-20T09:31:37.008Z",
        "supports": [
          "pmgc-qualification: official team confirms PMGC Gauntlet berth after BMSD win"
        ],
        "verificationNotes": "Original official team post read directly in browser, co-posted with iqooesports. Exact stage is Gauntlet. No direct Grand Finals claim. Release-time direct official-page metadata read confirms the champion/standings/qualification statement in the caption. This does not establish a complete review of every image or later post."
      },
      {
        "id": "publisher-pmgc-host",
        "title": "S2G Esports take the 2026 PUBG MOBILE World Cup trophy",
        "url": "https://press.levelinfinite.com/ar-AR/S2G-ESPORTS-TAKE-THE-2026-PUBG-MOBILE-WORLD-CUP-TROPHY-IN-NAILBITING-F",
        "publisher": "Level Infinite",
        "primary": true,
        "publishedAt": null,
        "accessedAt": "2026-10-19T12:26:37.365Z",
        "supports": [
          "pmgc-qualification: PMGC 2026 host country is Türkiye"
        ],
        "verificationNotes": "Publisher press release dated 17 August 2026 read directly; body explicitly locates 2026 PMGC in Türkiye. Used only for host country, not SOUL eligibility, exact PMGC dates or venue. Date-only publication label; exact timestamp not invented."
      },
      {
        "id": "te-rehosts",
        "title": "Day 1: Matches 4 and 5 rehost report",
        "url": "https://www.talkesport.com/mobile-gaming/bgmi/bmsd-2026-match-5-rehosted-heres-why/",
        "publisher": "TalkEsport",
        "primary": false,
        "publishedAt": null,
        "accessedAt": "2026-10-20T06:29:52.724Z",
        "supports": [
          "day-one-rehosts"
        ],
        "verificationNotes": "Direct page read 20 October: updated heading and opening say Matches 4 and 5. Reports four absent squads, 16 voided K9 finishes and no organizer explanation at the time of reporting. Does not independently substantiate a Nebula Match 4 win or a ping-related cause. Secondary reporting, not an organizer ruling. Subsequent direct broadcast frame verification establishes the original Nebula WWCD; ping cause remains unverified."
      },
      {
        "id": "te-day-one-table",
        "title": "Day 2 preview with accepted Day 1 standings",
        "url": "https://www.talkesport.com/mobile-gaming/bgmi/bmsd-2026-grand-finals-day-2-timings-maps-points-table-teams-and-more/",
        "publisher": "TalkEsport",
        "primary": false,
        "publishedAt": null,
        "accessedAt": "2026-10-20T06:29:52.724Z",
        "supports": [
          "day-one-rehosts: Nebula 20 and accepted results context",
          "gladiators-comeback: Day 1 18 points and rank 14",
          "smash-race: 8BIT Day 1 63",
          "day-one-rehosts: accepted TAG Match 4 winner corroborated by Sportskeeda Day 1 report"
        ],
        "verificationNotes": "Read dated Day 2 preview and Day 1 table. Used only for accepted Day 1 totals and positions. Schedule caveat retained in source; no match-start times copied. Accepted Match 4 winner TAG (14 points) and Nebula eight points corroborated in Sportskeeda Day 1 highlights, read via indexed publisher CDN: https://dujseks5cqq0r.cloudfront.net/bgmi/news-bmsd-2026-grand-finals-day-1-overall-points-table-highlights."
      },
      {
        "id": "sk-day-two-report",
        "title": "Grand Finals Day 2 standings and match summary",
        "url": "https://www.sportskeeda.com/bgmi/news-bmsd-2026-grand-finals-day-2-overall-standings-summary",
        "publisher": "Sportskeeda / Gametube",
        "primary": false,
        "publishedAt": null,
        "accessedAt": "2026-10-20T06:29:52.724Z",
        "supports": [
          "gladiators-comeback: Match 8 23-point win and 73 points after Day 2",
          "soul-day-two-finale: Match 12 20-point win and 88 points",
          "smash-race: 8BIT 116 and three wins",
          "v1ba-one-point: V1BA 55 after Day 2"
        ],
        "verificationNotes": "Original domain returned HTTP 405 to web open. Read the indexed publisher CDN copy at https://dujseks5cqq0r.cloudfront.net/bgmi/news-bmsd-2026-grand-finals-day-2-overall-standings-summary and corroborated Day 2 table/match winners with Sportsdunia. Secondary reporting; direct broadcast not watched."
      },
      {
        "id": "sd-day-three-report",
        "title": "Grand Finals Day 3 results and match highlights",
        "url": "https://www.sportsdunia.com/esports/bgmi-bmsd-2026-grand-finals-day-3-points-table",
        "publisher": "Sportsdunia",
        "primary": false,
        "publishedAt": null,
        "accessedAt": "2026-10-20T06:29:52.724Z",
        "supports": [
          "smash-race: V1BA deny SOUL in Match 17",
          "v1ba-one-point: V1BA win Matches 17 and 18"
        ],
        "verificationNotes": "Direct match-by-match page read. Used for closing winners and Match 17 description. Final point totals cross-checked against the existing organizer standings transcription; no molotov/last-finish attribution verified. Subsequent owner clip and primary broadcast inspection substantiate the closing Molotov scene; not derived from this secondary page."
      },
      {
        "id": "te-title-report",
        "title": "SOUL win BMSD: final-day results and Smash outcome",
        "url": "https://www.talkesport.com/mobile-gaming/bgmi/bmsd-2026-winner/",
        "publisher": "TalkEsport",
        "primary": false,
        "publishedAt": null,
        "accessedAt": "2026-10-20T06:29:52.724Z",
        "supports": [
          "smash-race: target 126, SOUL 127 after Match 14, no eligible later winner",
          "v1ba-one-point: final two wins and qualification gap"
        ],
        "verificationNotes": "Direct result report read and cross-checked with the TalkEsport BMSD event hub. Match-point eligibility requires a later win; the qualifying win itself does not clinch the title. No assertion that an additional point automatically guarantees BMIC qualification."
      },
      {
        "id": "kie-day-one-original-match-four",
        "title": "Official Day 1 broadcast: Nebula original Match 4 WWCD",
        "url": "https://www.youtube.com/watch?v=2arETtsT7gA&t=12045s",
        "publisher": "KRAFTON India Esports",
        "primary": true,
        "publishedAt": null,
        "accessedAt": "2026-10-20T06:38:22.860Z",
        "supports": [
          "day-one-rehosts: original Match 4 WWCD and nine finishes"
        ],
        "verificationNotes": "Direct browser frame inspected: GRAND FINALS DAY 1 MATCH 4, WWCD TEAM STATS, NBE, FINISHES 9. At 3:24:44 the broadcast match-order strip still shows NBE under M4. Paired with the accepted TAG Match 4 result in secondary match reporting and final organizer standings. Specific ping cause and exact erased total not inferred. Snapshot saved in BMSD moments evidence."
      },
      {
        "id": "kie-day-three-closing-fight",
        "title": "Official Day 3 broadcast: Match 18 closing Molotov sequence",
        "url": "https://www.youtube.com/watch?v=-FksRuHMPeM&t=16854s",
        "publisher": "KRAFTON India Esports",
        "primary": true,
        "publishedAt": null,
        "accessedAt": "2026-10-20T06:38:22.860Z",
        "supports": [
          "v1ba-one-point: Ralphie final survivor in Molotov flames; V1BA eight finishes at win"
        ],
        "verificationNotes": "Inspected owner-supplied 30.584-second local MKV excerpt (60fps, 2560x1440) and matched scene to official archive around 4:40:54–4:41:19. At clip 15–25 seconds Ralphie is last BLEG survivor, falls amid Molotov flames, teams remaining falls from two to one and V1BA finish counter remains eight through the winner animation. No motive or automatic qualification counterfactual claimed. Clip hash and frame observations stored privately; original file not uploaded or modified."
      }
    ],
    "media": [
      {
        "id": "cover-n-es-bmsd-2026",
        "src": "/assets/content/articles/cover-n-es-bmsd-2026.webp",
        "mobileSrc": null,
        "alt": "Illustration adapted from the supplied image of SOUL celebrating with their trophy.",
        "caption": "",
        "credit": "INFIRALS · AI-assisted illustration",
        "width": 1920,
        "height": 720,
        "rights": "Owner-authorized generated illustration. Supplied reference publication permission confirmed by the owner on 20 October 2026.",
        "permissionRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
        "decorative": false,
        "capturedAt": null,
        "redacted": true,
        "evidenceId": null
      },
      {
        "id": "illustration-n-es-bmsd-2026-team-v2",
        "src": "/assets/content/articles/illustration-n-es-bmsd-2026-team-v2.webp",
        "mobileSrc": null,
        "alt": "Helmeted SBlock and BEASTwyy raise a trophy while Rupesh supports it from the supply crate and Darky steadies the crate.",
        "caption": "",
        "credit": "INFIRALS · AI-assisted illustration",
        "width": 1200,
        "height": 675,
        "rights": "Owner-authorized generated illustration. Supplied reference publication permission confirmed by the owner on 20 October 2026.",
        "permissionRef": "docs/content/RELEASE-AUTHORIZATION-20261020.md",
        "decorative": false,
        "capturedAt": null,
        "redacted": true,
        "evidenceId": null
      }
    ],
    "heroId": "cover-n-es-bmsd-2026",
    "relatedIds": [
      "G-ES-01",
      "G-ES-02"
    ],
    "community": null,
    "evidence": {
      "status": "documentation-only",
      "disclosure": "AI-assisted reporting prepared for INFIRALS. Result and qualification details use the original organizer, team and publisher sources checked on 19 October. Official champion and standings captions and SOUL’s Gauntlet announcement were rechecked on 20 October; the full standings graphic retains its 19 October check. The turning-points section combines secondary match reporting checked on 20 October with selected frames from the official Day 1 broadcast and the closing Day 3 sequence, also supplied as a recording by the owner. Day-by-day gains are calculated from the reported tables. No on-site reporting or full broadcast review is claimed. This dated report uses the source checks listed below; later organizer changes may affect the result.",
      "testedVersions": [],
      "lastVerifiedAt": "2026-10-20T06:38:22.860Z",
      "reviewTrigger": "Before release, or immediately after an official result/penalty correction",
      "claims": []
    },
    "guide": null,
    "news": {
      "event": "BGMI Showdown 2026",
      "region": "India",
      "eventStart": "2026-09-22T00:00:00+05:30",
      "eventEnd": "2026-10-18T23:59:59+05:30",
      "timezone": "Asia/Kolkata",
      "status": "Completed; organizer announced champions on 18 October 2026",
      "factsAsOf": "2026-10-20T09:31:37.008Z",
      "uncertainty": "Standings may change through official penalties. PMGC qualification here means Gauntlet, not Grand Finals. Slot-transfer scenarios and exact PMGC dates/venue are not established.",
      "period": null,
      "results": [
        {
          "game": "BGMI",
          "organizer": "KRAFTON India Esports",
          "event": "BMSD 2026 Grand Finals",
          "outcome": "SOUL 155; Gladiators Esports 141; iQOO 8BIT 140",
          "sourceId": "kie-standings"
        }
      ]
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
    "privateNotes": "First public edition authorized by owner on 20 October 2026. Pre-publication revisions are retained separately in the draft archive. Assigned byline publication and supplied trophy-reference permission explicitly confirmed. No unperformed hands-on workflow test or named human review is claimed. BMSD article edition date is 18 October; online publication ledger uses the actual release-preparation date. Official source refresh attempts are recorded in the release report."
  }
];
