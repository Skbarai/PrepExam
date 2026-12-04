// Run with:  node tests/parser.test.js
// Each case is a small syllabus layout. Add your own when a new syllabus format gives wrong results.
const assert = require('assert');
const { parseSyllabus } = require('../js/syllabus_parser.js');

const cases = [
  {
    name: 'numbered subjects with papers and sections (NTC / Lok Sewa style)',
    text: `Paper II
Section (A):- 50 Marks
(2 Questions × 5 Marks + 4 Questions × 10 Marks)
1. Digital Signal Processing
1.1 Theory of Discrete-time linear Systems
1.2 Digital Filtering
2. Digital Systems Design
2.1 Design of Combinatorial and Sequential Logic
2.2 Programmable Logic Devices
Section (B):- 50 Marks
3. Operating Systems
3.1 Principles
3.2 Scheduling
3.3 Memory`,
    expect: [['Digital Signal Processing', 2], ['Digital Systems Design', 2], ['Operating Systems', 3]],
    groups: ['Paper II · Section A', 'Paper II · Section A', 'Paper II · Section B']
  },
  {
    name: 'UNIT headings, then 1.1 sections, then "Label: description" lines (GK style)',
    text: `MASTER SYLLABUS
EVALUATION
WEIGHTAGE
UNIT 1: Geography & History Module 1.1
1.1 Physical Geography
Physical Geography: Landforms and spatial distribution of Nepal.
Demography: Population dynamics and settlement.
1.2 History
Historical Milestones: Major events of Nepal and the World.
UNIT 2: Economy Module 1.2
2.1 Indicators
Economic Indicators: GDP, GNP, remittance and aid.
Infrastructure: Agriculture, industry, tourism and energy.
UNIT 3: Governance Module 1.3
3.1 Constitution
The Constitution: Parts 1 to 5 and Schedules.
Good Governance: Pillars and transparency.
SUMMARY TABLE
Unit 1 Geography Physical geography
Unit 2 Economy GDP and PCI`,
    expect: [['Geography & History', 3], ['Economy', 2], ['Governance', 2]]
  },
  {
    name: 'heading, then a description list that is split into topics',
    text: `1. General Reasoning Test (25 ×1 Mark = 25 Marks)
1.1 Logical Reasoning (9×1 Mark = 9 Marks)
Verbal Ability, Alphanumeric Series, Reasoning Analogies, Classification,
Coding-Decoding, Order & Ranking
1.2 Spatial Reasoning (8×1 Mark = 8 Marks)
Figure Series, Figure Analogy
2. Mathematics
2.1 Algebra
2.2 Calculus
3. Statistics
3.1 Mean
3.2 Variance`,
    expect: [['General Reasoning Test', 7], ['Mathematics', 2], ['Statistics', 2]]
  },
  { name: 'Unit / hours (university style)', text: `Course Title: Data Structures\nUnit 1: Introduction (4 hrs)\n1.1 ADT\n1.2 Big-O\nUnit 2: Stacks (6 hrs)\n2.1 Stack\n2.2 Queue\nUnit 3: Trees (8 hrs)\n3.1 Binary trees\n3.2 AVL\nReferences\n1. Tenenbaum`, expect: [['Introduction', 2], ['Stacks', 2], ['Trees', 2]] },
  { name: 'markdown / Word headings with bullets', text: `# Computer Networks\n- OSI\n- Routing\n# Operating Systems\n- Scheduling\n- Paging\n# Databases\n- SQL\n- Normalization`, expect: [['Computer Networks', 2], ['Operating Systems', 2], ['Databases', 2]] },
  { name: 'ALL CAPS headings with bullets', text: `COMPUTER NETWORKS\n• OSI\n• Routing\nOPERATING SYSTEMS\n• Scheduling\n• Paging\nDATABASES\n• SQL\n• Normalization`, expect: [['COMPUTER NETWORKS', 2], ['OPERATING SYSTEMS', 2], ['DATABASES', 2]] },
  { name: 'plain headings with bullets', text: `Computer Networks\n- OSI\n- Routing\nOperating Systems\n- Scheduling\n- Paging\nDatabases\n- SQL\n- Normalization`, expect: [['Computer Networks', 2], ['Operating Systems', 2], ['Databases', 2]] },
  { name: 'roman numerals and a) b) lists', text: `I. Computer Networks\na) OSI\nb) Routing\nII. Operating Systems\na) Scheduling\nb) Paging\nIII. Databases\na) SQL\nb) Normalization`, expect: [['Computer Networks', 2], ['Operating Systems', 2], ['Databases', 2]] },
  { name: 'Nepali digits', text: `१. सामान्य ज्ञान\n१.१ नेपालको भूगोल\n१.२ नेपालको इतिहास\n२. गणित\n२.१ अंकगणित\n२.२ बीजगणित\n३. संविधान\n३.१ मौलिक हक\n३.२ निर्देशक सिद्धान्त`, expect: [['सामान्य ज्ञान', 2], ['गणित', 2], ['संविधान', 2]] },
  { name: 'indented outline (no markers)', text: `Computer Networks\n    OSI model\n    Routing\nOperating Systems\n    Scheduling\n    Paging\nDatabases\n    SQL\n    Normalization`, expect: [['Computer Networks', 2], ['Operating Systems', 2], ['Databases', 2]] },
  { name: 'Subject: topic; topic; topic', text: `Computer Networks: OSI; TCP/IP; routing\nOperating Systems: processes; scheduling; deadlock`, expect: [['Computer Networks', 3], ['Operating Systems', 3]] },
  { name: 'numbered subjects with plain topic lines', text: `1. Computer Networks\nProtocol stack, switching\nLink layer: ARP, Ethernet\n2. Operating Systems\nScheduling\nPaging\n3. Databases\nSQL basics\nNormalization`, expect: [['Computer Networks', 2], ['Operating Systems', 2], ['Databases', 2]] },
  { name: 'section headings as subjects', text: `Section A: Computer Networks\n- OSI\n- Routing\nSection B: Operating Systems\n- Scheduling\n- Paging`, expect: [['Computer Networks', 2], ['Operating Systems', 2]] },
  { name: 'topics that start with "Unit", "Part", "Group" are not headings', text: `1. Software Engineering\n1.1 Unit testing, integration testing\n1.2 Part of the design process\n1.3 Group 5 elements\n2. Databases\n2.1 SQL\n2.2 Normalization\n3. Networks\n3.1 OSI\n3.2 Routing`, expect: [['Software Engineering', 3], ['Databases', 2], ['Networks', 2]] },
  {
    name: 'OCR noise: lost dots in numbers, a stray dash, "(ID)" instead of "(II)"',
    text: `Part (I) : - General Awareness (50 Marks)
1. | General Awareness (25 x1 Mark = 25 Marks)
1.1 Geography of Nepal
1.2 History of Nepal
Part (ID) : - Technical Subject (50 Marks)
7. Data structures
7.1 General concepts
7.2 Linear data structures
7.3 Trees
74 Algorithm design techniques
75 Hashing
76 Graphs
11. — Artificial Intelligence
11.1 Search
11.2 Game playing`,
    expect: [['General Awareness', 2], ['Data structures', 6], ['Artificial Intelligence', 2]],
    groups: ['Part I: General Awareness', 'Part II: Technical Subject', 'Part II: Technical Subject']
  },
  {
    name: 'running headers read slightly differently on some pages are removed',
    text: ['Nepal Telecom Ltd Syllabus 2081\n1. Networks\n1.1 OSI\n1.2 Routing', 'Nepal Telecom Ltd Syllabus 2O81\n1.3 Switching\n2. Databases\n2.1 SQL', 'Nepal Telecom Ltd Syllabus 2081\n2.2 Normalization\n3. Compilers\n3.1 Lexing\n3.2 Parsing', 'Nepal Telecom Ltd. Syllabus 2081\n3.3 Optimization'].join('\f') + '\f',
    expect: [['Networks', 3], ['Databases', 2], ['Compilers', 3]]
  },
  {
    name: 'OCR read every bullet as e / ¢ / ० (GK style with Label: text lines)',
    text: `UNIT 1: Geography Module 1.1
1.1 Physical Geography
० Physical Geography: Landforms of Nepal.
e Climate: Zones and livelihood.
¢ Natural Resources: Water, forests and minerals.
1.2 History
० Milestones: Major events.
e Culture: Customs and heritage.
UNIT 2: Economy Module 1.2
2.1 Indicators
e Economic Indicators: GDP, GNP and aid.
० Infrastructure: Agriculture, industry and energy.
UNIT 3: Governance Module 1.3
3.1 Constitution
e The Constitution: Parts 1 to 5.
¢ Good Governance: Pillars and transparency.`,
    expect: [['Geography', 5], ['Economy', 2], ['Governance', 2]]
  },
  { name: 'table syllabus: S.N. | Topic | Marks', text: `Course Syllabus\nS.N. Topic Marks\n1 Introduction to Programming 10\n2 Object Oriented Concepts 10\n3 Web Technologies 15\n4 Information Security 10`, flat: 4 },
  { name: 'Nepali numbering with a comma instead of a dot (OCR)', text: `१, सामान्य ज्ञान\n१.१ नेपालको भूगोल\n१.२ नेपालको इतिहास\n२. गणित\n२.१ अंकगणित\n२.२ बीजगणित\n३. संविधान\n३.१ मौलिक हक\n३.२ निर्देशक सिद्धान्त`, expect: [['सामान्य ज्ञान', 2], ['गणित', 2], ['संविधान', 2]] },
  { name: 'one topic per line (no structure)', text: `OSI model\nTCP/IP\nRouting algorithms\nScheduling\nPaging\nSQL`, flat: 6 },
  { name: 'empty and symbol-only text do not crash', text: `\n \n---\n***\n`, none: true }
];

let failed = 0;
cases.forEach((c) => {
  try {
    const r = parseSyllabus(c.text, 'case.txt');
    if (c.none) { assert.strictEqual(r.subjects.length, 0); }
    else if (c.flat) { assert.strictEqual(r.subjects.length, 1); assert.strictEqual(r.subjects[0].topics.length, c.flat); }
    else {
      assert.deepStrictEqual(r.subjects.map((s) => [s.name, s.topics.length]), c.expect);
      if (c.groups) assert.deepStrictEqual(r.subjects.map((s) => s.g), c.groups);
    }
    console.log('ok    ' + c.name);
  } catch (e) {
    failed++;
    console.log('FAIL  ' + c.name + '\n      ' + String(e.message).split('\n').slice(0, 6).join('\n      '));
  }
});
console.log(failed ? '\n' + failed + ' failed' : '\nAll ' + cases.length + ' cases passed');
process.exit(failed ? 1 : 0);
