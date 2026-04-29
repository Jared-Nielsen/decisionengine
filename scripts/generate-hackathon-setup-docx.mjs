import {
  Document, Packer, Paragraph, TextRun, HeadingLevel,
  Table, TableRow, TableCell, WidthType, ShadingType,
  BorderStyle, AlignmentType, convertInchesToTwip
} from 'docx';
import { writeFileSync } from 'fs';

// ── Palette ─────────────────────────────────────────────────────────────────
const DARK_BLUE  = '1F3864';
const MED_BLUE   = '2E5FA3';
const CODE_BG    = 'F0F0F0';
const WARN_BG    = 'FFF8E1';
const NOTE_BG    = 'E8F4FD';
const DANGER_BG  = 'FDECEA';
const OK_BG      = 'E8F5E9';
const WHITE      = 'FFFFFF';
const WARN_BORDER = 'F9A825';
const DANGER_BORDER = 'C62828';
const OK_BORDER   = '2E7D32';

// ── Helpers ──────────────────────────────────────────────────────────────────
const h1 = (text) => new Paragraph({
  children: [new TextRun({ text, bold: true, color: DARK_BLUE, size: 40 })],
  spacing: { before: 240, after: 120 },
  border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: DARK_BLUE } },
});

const h2 = (text) => new Paragraph({
  children: [new TextRun({ text, bold: true, color: DARK_BLUE, size: 28 })],
  spacing: { before: 360, after: 100 },
  border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: 'C8D8EA' } },
});

const h3 = (text) => new Paragraph({
  children: [new TextRun({ text, bold: true, color: MED_BLUE, size: 24 })],
  spacing: { before: 200, after: 60 },
});

const body = (...runs) => new Paragraph({
  children: runs.map(r =>
    typeof r === 'string'
      ? new TextRun({ text: r, size: 22 })
      : new TextRun({ size: 22, ...r })
  ),
  spacing: { after: 80 },
});

const code = (text) => new Paragraph({
  children: [new TextRun({ text, font: 'Courier New', size: 20 })],
  indent: { left: convertInchesToTwip(0.3) },
  shading: { type: ShadingType.CLEAR, fill: CODE_BG },
  border: { left: { style: BorderStyle.SINGLE, size: 12, color: MED_BLUE } },
  spacing: { before: 40, after: 40 },
});

const callout = (text, fill, borderColor, label = '') => new Paragraph({
  children: [
    ...(label ? [new TextRun({ text: label + ' ', bold: true, size: 22 })] : []),
    new TextRun({ text, size: 22, italics: !label }),
  ],
  indent: { left: convertInchesToTwip(0.3) },
  shading: { type: ShadingType.CLEAR, fill },
  border: { left: { style: BorderStyle.SINGLE, size: 14, color: borderColor } },
  spacing: { before: 60, after: 80 },
});

const warn   = (text) => callout(text, WARN_BG, WARN_BORDER, 'Note:');
const danger = (text) => callout(text, DANGER_BG, DANGER_BORDER, 'WARNING:');
const ok     = (text) => callout(text, OK_BG, OK_BORDER, 'Done:');
const verify = (text) => callout('Verify: ' + text, NOTE_BG, MED_BLUE);

const bullet = (text, bold = false) => new Paragraph({
  children: [new TextRun({ text, size: 22, bold })],
  bullet: { level: 0 },
  spacing: { after: 40 },
});

const numbered = (text, n) => new Paragraph({
  children: [new TextRun({ text, size: 22 })],
  numbering: { reference: 'default-numbering', level: 0 },
  spacing: { after: 40 },
});

const spacer = () => new Paragraph({ spacing: { after: 120 } });

const stepHeader = (num, title, optional = false) => new Paragraph({
  children: [
    new TextRun({ text: `Step ${num}  `, bold: true, color: WHITE, size: 22, highlight: undefined }),
    new TextRun({ text: title, bold: true, color: DARK_BLUE, size: 24 }),
    ...(optional ? [new TextRun({ text: '  (optional)', color: '7B7B7B', size: 20, italics: true })] : []),
  ],
  spacing: { before: 220, after: 80 },
  border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: 'C8D8EA' } },
});

// ── Table helpers ────────────────────────────────────────────────────────────
const headerCell = (text, widthPct) => new TableCell({
  children: [new Paragraph({ children: [new TextRun({ text, bold: true, color: WHITE, size: 20 })] })],
  shading: { type: ShadingType.CLEAR, fill: DARK_BLUE },
  width: widthPct ? { size: widthPct, type: WidthType.PERCENTAGE } : undefined,
  margins: { top: 60, bottom: 60, left: 100, right: 100 },
});

const dataCell = (text, shade, mono = false) => new TableCell({
  children: [new Paragraph({ children: [new TextRun({ text, size: 20, font: mono ? 'Courier New' : undefined })] })],
  shading: shade ? { type: ShadingType.CLEAR, fill: 'F5F8FB' } : undefined,
  margins: { top: 50, bottom: 50, left: 100, right: 100 },
});

// ── Credentials table ────────────────────────────────────────────────────────
const credsTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  rows: [
    new TableRow({ children: [headerCell('Item', 35), headerCell('Where to find it', 65)] }),
    ...[
      ['Azure username',   'Welcome email — format: XXXX-hackspr-XXXX@devmpc.com'],
      ['Azure password',   'Welcome email (temporary — change it in Step A2)'],
      ['VM username',      'Welcome email — your employee code (e.g. q3g8)'],
      ['VM password',      'Stored in Azure Key Vault — retrieved in Step A3'],
    ].map(([a, b], i) => new TableRow({ children: [dataCell(a, i%2!==0), dataCell(b, i%2!==0)] })),
  ],
});

// ── Gotchas table ─────────────────────────────────────────────────────────────
const gotchasTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  rows: [
    new TableRow({ children: [headerCell('#', 5), headerCell('Rule', 45), headerCell('Why it matters', 50)] }),
    ...[
      ['1', 'Always work inside WSL. Open VS Code from WSL with: code .', 'Editing WSL files from Windows Explorer breaks file-watching and hot reload.'],
      ['2', 'Clone repos into ~/projects/ — NOT into /mnt/c/...', 'npm install is many times faster on the WSL filesystem than on a Windows drive.'],
      ['3', 'Env vars for Vite must start with VITE_  (e.g. VITE_ANTHROPIC_API_KEY=...)', 'Variables without the prefix are invisible to browser code — a silent failure.'],
      ['4', 'Never commit your API key. Add .env*.local to .gitignore before your first git add.', 'Leaked keys must be revoked immediately and can incur unexpected charges.'],
      ['5', 'Do not commit any code to Azure DevOps before the hackathon starts.', 'Only a blank README is allowed before the start. Anything else disqualifies the team.'],
      ['6', 'The first WSL Ubuntu boot downloads ~1 GB of Ubuntu.', 'Do not attempt this for the first time on Monday morning at 8 AM.'],
    ].map(([n, rule, why], i) => new TableRow({ children: [dataCell(n, i%2!==0), dataCell(rule, i%2!==0), dataCell(why, i%2!==0)] })),
  ],
});

// ── Document ──────────────────────────────────────────────────────────────────
const doc = new Document({
  numbering: {
    config: [{
      reference: 'default-numbering',
      levels: [{ level: 0, format: 'decimal', text: '%1.', alignment: AlignmentType.START, style: { paragraph: { indent: { left: convertInchesToTwip(0.375), hanging: convertInchesToTwip(0.25) } } } }],
    }],
  },
  styles: {
    default: { document: { run: { font: 'Calibri', size: 22 } } },
  },
  sections: [{
    properties: {
      page: { margin: { top: convertInchesToTwip(1), bottom: convertInchesToTwip(1), left: convertInchesToTwip(1.15), right: convertInchesToTwip(1.15) } },
    },
    children: [

      // ── Title ──────────────────────────────────────────────────────────────
      h1('2026 Hackathon — PC Setup Guide'),
      body('Follow these steps top-to-bottom on any Windows PC. Every step includes a verification command so you know it worked.'),
      body({ text: 'Total time: ~90 minutes with good internet. Budget 2 hours and you will have buffer.', italics: true }),
      warn('Do this the day before the hackathon, not Monday morning at 8 AM. The first WSL Ubuntu boot downloads ~1 GB. Do not show up expecting to install on-site.'),
      spacer(),

      // ── Part 1: Azure VM ───────────────────────────────────────────────────
      h2('Part 1 — Azure VM Access'),
      body('You will receive a welcome email with your unique credentials. Keep it handy. These credentials are personal — do not share them.'),
      spacer(),
      credsTable,
      spacer(),

      stepHeader('A1', 'Log in to Azure Portal'),
      body('1.  Open a browser and go to portal.azure.com'),
      body('2.  Sign in with your Azure username and the temporary password from your welcome email.'),

      stepHeader('A2', 'Change your password'),
      body('Azure will prompt you to change your password on first login. Do so immediately.'),

      stepHeader('A3', 'Retrieve your VM password from Key Vault'),
      body('1.  In the Azure Portal search bar, type Key Vault and click it.'),
      body('2.  Click your uniquely named Key Vault (it matches your username prefix).'),
      body('3.  On the left menu, click Objects → Secrets.'),
      body('4.  Click your named secret, then click the version number under "Current Version".'),
      body('5.  Click Show Secret Value. This is your VM password — copy it somewhere safe.'),

      stepHeader('A4', 'Connect to your VM via Bastion'),
      body('1.  In the Azure Portal, go to Virtual Machines.'),
      body('2.  Click your VM, then click Connect → Connect with Bastion.'),
      body('3.  Username: your VM username (employee code — NOT the long email address).'),
      body('4.  Password: the secret you copied from Key Vault.'),
      body('5.  Click Connect. You are in.'),
      danger('Do NOT implement any code on the VM before the hackathon starts. Committing anything other than a blank README will disqualify the team. This connection test is just to confirm access works.'),
      spacer(),

      // ── Part 2: Laptop Setup ───────────────────────────────────────────────
      h2('Part 2 — Laptop Setup (install in this exact order)'),

      stepHeader(1, 'Windows Updates'),
      body('WSL2 requires Windows 10 version 21H2 or later (any Windows 11 build is fine).'),
      body('1.  Press Windows key → Settings → Windows Update.'),
      body('2.  Click Check for updates. Install everything and reboot.'),
      body('3.  Repeat until no more updates are pending.'),
      verify('Press Win + R, type winver, press Enter. Confirm build is Windows 10 ≥ 21H2 or any Windows 11.'),

      stepHeader(2, 'WSL2 + Ubuntu'),
      body('This is the foundation. Everything else runs inside WSL — think of it as a full Linux computer living inside your Windows PC.'),
      body('1.  Press the Windows key, search for PowerShell, right-click it, and choose "Run as Administrator".'),
      body('2.  Paste this command and press Enter:'),
      code('wsl --install -d Ubuntu'),
      body('3.  When prompted, reboot your PC.'),
      body('4.  After reboot, Ubuntu opens automatically. Create a UNIX username and password — pick something simple and memorable. This is your Linux account, separate from your Windows login.'),
      warn('The first launch downloads ~1 GB. This is the longest step. Start it early.'),
      verify('Open PowerShell and run: wsl -l -v  —  you should see Ubuntu listed with STATE Running and VERSION 2.'),

      stepHeader(3, 'Windows Terminal'),
      body('A much better terminal than Command Prompt. Lets you run WSL, PowerShell, and regular command prompt in side-by-side tabs.'),
      body('1.  Open the Microsoft Store (search "Microsoft Store" in the Start menu).'),
      body('2.  Search for Windows Terminal and click Install.'),
      verify('Launch Windows Terminal. Click the ˅ (down arrow) next to the + tab button — "Ubuntu" should appear in the dropdown.'),

      stepHeader(4, 'Git for Windows (Windows-side)'),
      body('Allows Windows tools like VS Code to communicate with Git repositories.'),
      body('1.  Go to https://git-scm.com/download/win in your browser.'),
      body('2.  Download and run the installer with all default options.'),
      verify('Open PowerShell and run: git --version  —  should print a version number.'),

      stepHeader(5, 'Git inside WSL Ubuntu (Linux-side)'),
      body('This is the Git that all project commands will use. Open Windows Terminal → Ubuntu tab and run:'),
      code('sudo apt update && sudo apt install -y git'),
      body('Then configure it with your name and work email:'),
      code('git config --global user.name "Your Full Name"'),
      code('git config --global user.email "you@marathon.com"'),
      verify('git --version inside WSL should print a version number.'),

      stepHeader(6, 'VS Code (Visual Studio Code)'),
      body('The code editor everyone on the team will use. It integrates directly with WSL.'),
      body('1.  Go to https://code.visualstudio.com/ and download for Windows.'),
      body('2.  Run the installer. During installation, check the box "Add to PATH".'),
      verify('Open PowerShell and run: code --version  —  should print a version number.'),

      stepHeader(7, 'VS Code — WSL Extension'),
      body('Lets VS Code edit files that live inside WSL. Without it, editing is slow and unreliable.'),
      body('1.  Open VS Code.'),
      body('2.  Press Ctrl + Shift + X to open the Extensions panel.'),
      body('3.  Search for WSL and install the extension called "WSL" by Microsoft.'),
      verify('From WSL terminal, type: code .  —  VS Code should open showing "WSL: Ubuntu" in the bottom-left corner.'),

      stepHeader(8, 'Node.js 20 LTS (inside WSL)'),
      body('The JavaScript runtime that powers the dev server and all project tooling. We use nvm to install it.'),
      body('Open Windows Terminal → Ubuntu tab and run:'),
      code('curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash'),
      body('Close the Ubuntu tab and open a new one (this reloads the shell so nvm is available), then run:'),
      code('nvm install 20'),
      code('nvm use 20'),
      code('nvm alias default 20'),
      verify('node -v should print v20.x.x   and   npm -v should print 10.x.x or higher.'),

      stepHeader(9, 'Quality-of-life tools in WSL'),
      body('Installs a set of small utilities used throughout the hackathon. Run in WSL Ubuntu:'),
      code('sudo apt install -y curl wget jq tree htop unzip build-essential'),
      verify('jq --version and tree --version both print version numbers.'),

      stepHeader(10, 'Azure DevOps / Git repo access'),
      body('Your source code lives in Azure DevOps. Log in to confirm access:'),
      body('1.  Go to aex.dev.azure.com in your browser.'),
      body('2.  Sign in with your Azure username and new password.'),
      body('3.  Confirm you can see the project repository.'),
      warn('The exact SSH key or credential setup may vary by team. Your coach will guide you through the clone step on Monday morning if needed.'),

      stepHeader(11, 'Modern browser', true),
      body('You already have Edge. Install Chrome as a backup for cross-browser testing.'),
      body('Go to https://www.google.com/chrome/ and install it.'),
      verify('Press F12 in Chrome — the Developer Tools panel should open.'),

      stepHeader(12, 'Anthropic API Key', true),
      body('Only needed if your project will have an AI chatbot or use Claude for analysis.'),
      body('1.  Go to console.anthropic.com and sign in or create an account.'),
      body('2.  Go to Settings → API Keys → Create Key.'),
      body('3.  Load $5–10 of credits (enough for the whole hackathon).'),
      body('4.  Copy the key. In your project, paste it into a .env.local file as:'),
      code('VITE_ANTHROPIC_API_KEY=sk-ant-...'),
      danger('Never commit your API key to git. Always put it in .env.local (which is gitignored). If you accidentally commit it, revoke the key immediately.'),

      stepHeader(13, 'Claude Code CLI', true),
      body('An AI pair-coder that lives in your terminal. It can read, write, and run code in your repo. Massively speeds up the hackathon.'),
      body('Run in WSL Ubuntu:'),
      code('npm install -g @anthropic-ai/claude-code'),
      body('In your project folder, type claude to start a session.'),
      verify('claude --version prints a version number.'),

      stepHeader(14, 'Docker Desktop', true),
      body('Only needed if your project runs local databases or containerized services.'),
      body('1.  Go to https://www.docker.com/products/docker-desktop/ and install it.'),
      body('2.  Reboot after install.'),
      body('3.  Open Docker Desktop → Settings → Resources → WSL Integration → enable for Ubuntu.'),
      verify('In WSL: docker run hello-world  —  should print "Hello from Docker!"'),
      spacer(),

      // ── Part 3: Smoke Test ────────────────────────────────────────────────
      h2('Part 3 — Final Smoke Test'),
      body('After completing all steps above, run this end-to-end test to confirm your environment is working.'),
      spacer(),
      body('Open Windows Terminal → Ubuntu tab and run:'),
      code('cd ~'),
      code('mkdir -p projects && cd projects'),
      body('Your coach will give you the clone URL on Monday. Once you have it:'),
      code('git clone <YOUR-REPO-URL>'),
      code('cd <repo-folder>'),
      code('npm install'),
      code('npm run dev'),
      ok('SUCCESS: Your browser opens at http://localhost:5173 and the app loads. Your environment is 100% ready.'),
      warn('If npm install hangs on csstype or similar: press Ctrl+C and retry with:  npm install --legacy-peer-deps'),
      spacer(),

      // ── Part 4: Gotchas ───────────────────────────────────────────────────
      h2('Part 4 — Critical Gotchas (read before Monday)'),
      gotchasTable,
      spacer(),

      // ── Part 5: Order ─────────────────────────────────────────────────────
      h2('Part 5 — Recommended Install Order (Sunday Evening)'),
      body('Follow this sequence to avoid dependency issues:'),
      spacer(),
      body({ text: 'Steps 1–3', bold: true }, ' (Windows Updates → WSL2 → Windows Terminal) → Reboot'),
      body({ text: 'Steps 4–5', bold: true }, ' (Git on Windows + Git in WSL)'),
      body({ text: 'Steps 6–7', bold: true }, ' (VS Code + WSL Extension)'),
      body({ text: 'Steps 8–9', bold: true }, ' (Node.js via nvm + CLI tools)'),
      body({ text: 'Step 10', bold: true }, '  (Azure DevOps login check)'),
      body({ text: 'Step 11', bold: true }, '  (Chrome browser)'),
      body({ text: 'Smoke test', bold: true }, ' — clone a repo and run npm run dev'),
      body({ text: 'Steps 12–13', bold: true }, ' (Anthropic API key + Claude Code) — only if your project uses AI'),
      body({ text: 'Step 14', bold: true }, '  (Docker) — only if your project uses containers'),
      spacer(),
      ok('If localhost:5173 loads in Chrome after the smoke test, your environment is fully ready. See you Monday.'),
    ],
  }],
});

const buffer = await Packer.toBuffer(doc);
writeFileSync('_docs/hackathon-setup-guide.docx', buffer);
console.log('Created _docs/hackathon-setup-guide.docx');
