# Set up your first Java SMP server

Private owner review — G-MC-01, revision 2

Fingerprint: `219781d84f201325dce662a406fe5bc57b3c33c469067f02a85833130545585d`

Status: draft; contributor TBD; editorial approval pending; publishedAt null; release null.

Prepare a private Paper server, check a local connection, and plan a backup you can restore before inviting friends.

## Before you start

- A computer you control, a separate empty server folder, and space for a second copy.
- A licensed Minecraft Java Edition client for the join check; Bedrock needs a separate setup.
- A Java runtime matched to the chosen Paper release, and the server operator's agreement to Minecraft's EULA.

Start with one computer and a local connection. That keeps router settings and hosting decisions out of your first troubleshooting session. Paper runs a Java Edition server with plugin support. This walkthrough uses Paper; it does not compare hosts or promise a particular player count.

## 1. Match the server, Java and client

Anchor: choose-version

Open Paper's getting-started page and choose a release your client and any planned plugins support. Its current table pairs Paper 26.1+ with Java 25 and 1.20–1.21.11 with Java 21. Write down the exact Minecraft release and Paper build you download. These are documentation requirements; no Paper build has been started for this draft.

Read the runtime version before downloading a matching server. This command does not install Java.

```powershell
java -version
```

If Java is missing or the version is wrong, stop and arrange an appropriate installation with the machine owner. Leave memory for the operating system and game client. The memory value in the example below is an editable example, not a measured capacity recommendation.

## 2. Keep the server in its own folder

Anchor: dedicated-folder

Download only from Paper's official download link. Create a new folder such as C:\MinecraftLab\first-smp and place the JAR there. Enable visible file extensions so a filename ending in .jar is clear. Keep this folder separate from personal worlds, downloads and an existing server. Record the filename and download provenance.

Example only: replace paper.jar with the exact filename and adjust the memory limit for your machine.

```powershell
Set-Location 'C:\MinecraftLab\first-smp'
java -Xmx2G -jar '.\paper.jar' --nogui
```

## 3. Read the EULA before proceeding

Anchor: eula-and-first-start

The first run may stop and create an eula.txt file. Read Minecraft's linked EULA yourself. Only an authorized operator who agrees should set eula=true. Prepare the loopback settings in the next step before starting again. Do not treat a copied startup script as consent. Wait for startup to finish; if it fails, keep the first relevant error and check the Java/server pairing before retrying.

## 4. Start with a loopback-only configuration

Anchor: local-properties

Keep the server stopped while editing server.properties; create that file in the test folder if it is absent. For this same-computer check, use the settings below before the first accepted startup. server-ip=127.0.0.1 limits the listener to the local computer; a friend on another computer cannot join this configuration. Keep online-mode enabled. A whitelist limits access; it does not replace account authentication.

Local-test properties. Preserve unrelated generated settings. Do not copy this over a live server's file.

```properties
server-ip=127.0.0.1
server-port=25565
online-mode=true
white-list=true
enforce-whitelist=true
enable-rcon=false
enable-query=false
```

## 5. Add yourself and check a local join

Anchor: join-and-access

Restart the server. In the server console, enter whitelist add followed by your exact Java username, then whitelist list. Launch the matching Java client, choose Multiplayer and Direct Connection, and enter 127.0.0.1:25565. Confirm you can move, place a recognizable block and leave. Give operator rights only when an administrative task needs them. A ready log alone does not prove a successful join or whitelist denial.

Console examples; replace the username. Commands typed in the server console have no leading slash.

```text
whitelist add YOUR_JAVA_NAME
whitelist list
stop
```

## 6. Stop, copy and restore on a separate test folder

Anchor: backup-and-restore

Type stop and wait for the Java process to exit. Copy the entire server directory to a separate backup location, keeping worlds, properties and plugin files together. Label it with the exact server version. Restore by copying that backup into another empty directory; never overwrite the only working copy. Keep the restored test bound to loopback and run only one copy on port 25565. Join the restored world and check your block and inventory. That final check is still pending for this draft.

Before sharing access, decide who will maintain the server and backups. A remote-host setup needs its own access, firewall and restore checks. This guide stops at local validation; no public port forwarding, tunnel or hosting change is required here.

## 7. Diagnose one failure at a time

Anchor: startup-and-join-problems

If Java reports an unsupported class version, compare java -version with Paper's release table. If the JAR cannot be opened, check the current directory and actual filename. If the port is in use, stop only the server process you recognize or choose a different local test port. For a join failure, check client version, listener address, startup completion and whitelist spelling in that order. Keep authentication enabled while investigating account errors.

- Connection refused: confirm the process is still running and the client port matches server.properties.
- You are not whitelisted: check the exact Java account name, not a Bedrock gamertag.
- Backup looks complete but restore fails: preserve both directories and inspect the restored startup log. File-copy success alone cannot establish world integrity.

## 8. Make the next change on a copy

Anchor: next-server-change

Once local joining and restore both work, use the related Paper plugin guide for one controlled change. Keep a record of what changed and the last working backup. Delay plugins and remote access until the baseline checks pass.

## Sources and evidence

Documentation-based draft. No Paper startup, Minecraft client join, whitelist-denial or world-restore test has been performed. A separate synthetic file-copy check cannot prove a Minecraft backup. Exact server/client versions and owner evidence are pending.

- [Getting started](https://docs.papermc.io/paper/getting-started/) — PaperMC. Accessed 2026-10-19T11:33:40Z. Supports: choose-version, dedicated-folder. Read 19 October 2026; page shows update 18 September 2026. 26.1+ / Java 25 and 1.20–1.21.11 / Java 21 are documented pairs, not tested versions.
- [server.properties](https://docs.papermc.io/paper/reference/server-properties/) — PaperMC. Accessed 2026-10-19T11:33:40Z. Supports: local-properties, join-and-access. Read directly during C3. Publication/update date not established; recheck before release.
- [Updating](https://docs.papermc.io/paper/updating/) — PaperMC. Accessed 2026-10-19T11:33:40Z. Supports: backup-and-restore. Backup coverage: worlds, server configuration, plugin configuration/JARs. Page shows update 7 October 2025. Whole-directory restore procedure is editorial advice, pending real-world test.
- [Minecraft server download](https://www.minecraft.net/en-us/download/server) — Mojang / Microsoft. Accessed 2026-10-19T11:33:40Z. Supports: eula-and-first-start. Read directly during C3. Publication/update date not established; recheck before release.
- [Minecraft EULA](https://www.minecraft.net/en-us/eula) — Mojang / Microsoft. Accessed 2026-10-19T11:33:40Z. Supports: eula-and-first-start. Read for the operator-consent boundary only. No legal interpretation or EULA acceptance performed.

Related internal IDs: G-MC-02. Public related links remain hidden until eligible.

Owner decision: pending for this exact revision/fingerprint. Attribution and AI-disclosure approval remain pending; editorial approval does not authorize publication or deployment.
