import {
  Document, Packer, Paragraph, TextRun, HeadingLevel,
  Table, TableRow, TableCell, WidthType, ShadingType,
  BorderStyle, AlignmentType, convertInchesToTwip
} from 'docx';
import { writeFileSync } from 'fs';

const DARK_BLUE = '1F3864';
const MED_BLUE  = '2E5FA3';
const CODE_BG   = 'F3F3F3';
const WARN_BG   = 'FFF8E1';
const NOTE_BG   = 'E8F4FD';
const WHITE     = 'FFFFFF';

const heading1 = (text) => new Paragraph({
  text,
  heading: HeadingLevel.HEADING_1,
  spacing: { before: 320, after: 120 },
  run: { color: DARK_BLUE },
});

const heading2 = (text) => new Paragraph({
  text,
  heading: HeadingLevel.HEADING_2,
  spacing: { before: 280, after: 80 },
  run: { color: DARK_BLUE },
});

const heading3 = (text) => new Paragraph({
  text,
  heading: HeadingLevel.HEADING_3,
  spacing: { before: 200, after: 60 },
  run: { color: MED_BLUE },
});

const body = (text) => new Paragraph({
  children: [new TextRun({ text, size: 22 })],
  spacing: { after: 80 },
});

const code = (text) => new Paragraph({
  children: [new TextRun({ text, font: 'Courier New', size: 20 })],
  indent: { left: convertInchesToTwip(0.3) },
  shading: { type: ShadingType.CLEAR, fill: CODE_BG },
  border: { left: { style: BorderStyle.SINGLE, size: 12, color: MED_BLUE } },
  spacing: { before: 60, after: 60 },
});

const bullet = (text, bold = false) => new Paragraph({
  children: [new TextRun({ text, size: 22, bold })],
  bullet: { level: 0 },
  spacing: { after: 40 },
});

const note = (text) => new Paragraph({
  children: [new TextRun({ text, size: 22, italics: true })],
  indent: { left: convertInchesToTwip(0.3) },
  shading: { type: ShadingType.CLEAR, fill: NOTE_BG },
  border: { left: { style: BorderStyle.SINGLE, size: 12, color: MED_BLUE } },
  spacing: { before: 60, after: 80 },
});

const warn = (text) => new Paragraph({
  children: [new TextRun({ text, size: 22, italics: true })],
  indent: { left: convertInchesToTwip(0.3) },
  shading: { type: ShadingType.CLEAR, fill: WARN_BG },
  border: { left: { style: BorderStyle.SINGLE, size: 12, color: 'F9A825' } },
  spacing: { before: 60, after: 80 },
});

const hr = () => new Paragraph({
  border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CCCCCC' } },
  spacing: { before: 160, after: 160 },
});

// ── Tables ──────────────────────────────────────────────────────────────────

const headerCell = (text) => new TableCell({
  children: [new Paragraph({ children: [new TextRun({ text, bold: true, color: WHITE, size: 20 })] })],
  shading: { type: ShadingType.CLEAR, fill: DARK_BLUE },
  margins: { top: 60, bottom: 60, left: 100, right: 100 },
});

const dataCell = (text, shade = false) => new TableCell({
  children: [new Paragraph({ children: [new TextRun({ text, size: 20, font: text.startsWith('git ') || text.startsWith('npm ') || text.startsWith('claude') ? 'Courier New' : undefined })] })],
  shading: shade ? { type: ShadingType.CLEAR, fill: 'F7F7F7' } : undefined,
  margins: { top: 50, bottom: 50, left: 100, right: 100 },
});

const cheatSheet = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  rows: [
    new TableRow({ children: [headerCell('What you want to do'), headerCell('Command')] }),
    ...[
      ['Switch to develop',       'git checkout develop'],
      ['Get the latest code',     'git pull'],
      ['Create a new branch',     'git checkout -b feature/<name>'],
      ['Start the dev server',    'npm run dev'],
      ['Check for errors',        'npm run typecheck'],
      ['Stage all changes',       'git add -A'],
      ['Commit your work',        'git commit -m "feat(<name>): <description>"'],
      ['Push your branch',        'git push -u origin feature/<name>'],
      ['Start Claude Code',       'claude'],
    ].map(([a, b], i) => new TableRow({ children: [dataCell(a, i % 2 !== 0), dataCell(b, i % 2 !== 0)] })),
  ],
});

const mistakesTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  rows: [
    new TableRow({ children: [headerCell('Mistake'), headerCell('How to avoid it')] }),
    ...[
      ['Working directly on develop or main',     'Always create a feature/ branch first (Step 3)'],
      ['Committing broken code',                  'Run npm run typecheck before every commit (Step 7)'],
      ['Forgetting to pull before starting',      'Always run git checkout develop && git pull first (Step 2)'],
      ['Merging to main too early',               'Only merge develop → main when the feature is done and tested'],
      ['Staging secrets or API keys',             'Check git status before git add -A; never commit .env.local'],
    ].map(([a, b], i) => new TableRow({ children: [dataCell(a, i % 2 !== 0), dataCell(b, i % 2 !== 0)] })),
  ],
});

// ── Document ─────────────────────────────────────────────────────────────────

const doc = new Document({
  styles: {
    default: {
      document: { run: { font: 'Calibri', size: 22 } },
    },
  },
  sections: [{
    properties: {
      page: { margin: { top: convertInchesToTwip(1), bottom: convertInchesToTwip(1), left: convertInchesToTwip(1.15), right: convertInchesToTwip(1.15) } },
    },
    children: [
      heading1('New Project Guide'),
      body('How to build, commit, and ship a sub-project — step by step.'),
      body('Written for anyone, even if you have never written code before.'),
      hr(),

      heading2('Part 1 — Before you start a new project'),

      heading3('Step 1 — Open a terminal in the repo folder'),
      body('In VS Code, press Ctrl + ` (the backtick key, top-left of the keyboard) to open the terminal. You should see a folder path ending in decisionengine.'),

      heading3('Step 2 — Make sure you are up to date'),
      body('Always start from the latest develop branch. Run these two commands one at a time:'),
      code('git checkout develop'),
      code('git pull'),
      body('This switches you to the shared development branch and downloads any work your teammates have added since you last worked on the repo.'),

      heading3('Step 3 — Create a feature branch'),
      body('Give your branch a short, descriptive name using the format feature/<what-it-does>.'),
      code('git checkout -b feature/my-new-project'),
      body('Replace my-new-project with something meaningful, e.g. feature/pump-monitoring or feature/work-order-tracker.'),
      note('You are now on a safe, isolated branch. Nothing you do here affects anyone else\'s work until you deliberately merge it.'),
      hr(),

      heading2('Part 2 — Build the project with Claude Code'),

      heading3('Step 4 — Start Claude Code'),
      body('In the terminal, type:'),
      code('claude'),
      body('This opens the Claude Code interactive session.'),

      heading3('Step 5 — Describe the project to Claude'),
      body('Tell Claude what you want to build. Be as specific as you can about:'),
      bullet('What the project is called'),
      bullet('What problem it solves'),
      bullet('What screens or pages it should have'),
      bullet('Any data or workflows it needs'),
      body('Example prompt:'),
      note('"Build a new sub-project called Pump Monitoring. It should have a dashboard showing pump health, a list of alerts, and a settings page. Follow the same ProjectManifest pattern the other projects use."'),
      body('Claude will scaffold the new folder, create all the files, and register the project automatically.'),

      heading3('Step 6 — Review the running app'),
      body('In a second terminal window, start the dev server:'),
      code('npm run dev'),
      body('Open your browser to http://localhost:5173 and click through the new project. Tell Claude about anything that needs fixing.'),

      heading3('Step 7 — Run the type-check (error check)'),
      body('Before saving your work, make sure there are no code errors:'),
      code('npm run typecheck'),
      body('If errors appear, paste them into Claude and ask it to fix them. Repeat until the command finishes with no errors listed.'),
      hr(),

      heading2('Part 3 — Commit your work'),

      heading3('Step 8 — Stage your changes'),
      body('Once you are happy, stage all the new and modified files:'),
      code('git add -A'),
      warn('Note: If you have a file containing API keys (like .env.local), do not include it. Run git status first to see the list, and use git add <specific-file> if needed.'),

      heading3('Step 9 — Commit with a clear message'),
      body('Write a short message describing what you built:'),
      code('git commit -m "feat(pump-monitoring): add Pump Monitoring sub-project"'),
      body('Good commit message formats:'),
      bullet('feat(<project-name>): <what you added>'),
      bullet('fix(<project-name>): <what you fixed>'),
      bullet('chore: <housekeeping task>'),

      heading3('Step 10 — Push to the remote'),
      body('Send your branch up to Azure DevOps so it is saved in the cloud:'),
      code('git push -u origin feature/my-new-project'),
      hr(),

      heading2('Part 4 — Merge into develop (Pull Request)'),

      heading3('Step 11 — Open a Pull Request to develop'),
      body('1. Go to Azure DevOps → your repo → Pull Requests → New Pull Request.'),
      body('2. Set:'),
      bullet('Source branch: your feature branch'),
      bullet('Target branch: develop'),
      body('3. Write a title and a short description of what the project does.'),
      body('4. Assign a reviewer if your team requires one.'),
      body('5. Click Create.'),

      heading3('Step 12 — Get the PR approved and complete it'),
      body('Once a reviewer approves (or if you are working solo), click Complete to merge into develop. You can then delete the feature branch — it is no longer needed.'),
      hr(),

      heading2('Part 5 — Ship to main'),
      body('main is the production branch. Only merge to main when the feature is fully tested and ready.'),

      heading3('Step 13 — Open a Pull Request from develop to main'),
      body('1. In Azure DevOps, create another Pull Request:'),
      bullet('Source branch: develop'),
      bullet('Target branch: main'),
      body('2. Title it with what has changed, e.g. "Release: Pump Monitoring sub-project".'),
      body('3. Complete the PR when approved.'),
      warn('Rule of thumb: Only merge develop → main when everything in develop is working and tested. If any feature is still in progress, wait until it is finished before doing this step.'),
      hr(),

      heading2('Part 6 — Start the next project'),

      heading3('Step 14 — Pull the latest and repeat'),
      body('Go back to your terminal and run:'),
      code('git checkout develop'),
      code('git pull'),
      body('Then go back to Step 3 and create a new feature branch for your next project. Each project gets its own branch and its own Pull Request — they never interfere with each other.'),
      hr(),

      heading2('Quick Reference Cheat Sheet'),
      cheatSheet,
      new Paragraph({ spacing: { after: 160 } }),

      heading2('Common Mistakes to Avoid'),
      mistakesTable,
    ],
  }],
});

const buffer = await Packer.toBuffer(doc);
writeFileSync('_docs/new-project-guide.docx', buffer);
console.log('Created _docs/new-project-guide.docx');
